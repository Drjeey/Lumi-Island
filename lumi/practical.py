"""Small local tools with bounded inputs and explicit saved data."""
import ast
import json
import math
import operator
import os
import re
import threading
import uuid
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen
from zoneinfo import ZoneInfo

from .config import DATA_DIR

_OPS = {ast.Add:operator.add, ast.Sub:operator.sub, ast.Mult:operator.mul, ast.Div:operator.truediv,
        ast.FloorDiv:operator.floordiv, ast.Mod:operator.mod, ast.Pow:operator.pow}
UNITS = {'mm':('length',.001),'cm':('length',.01),'m':('length',1),'km':('length',1000),
         'in':('length',.0254),'ft':('length',.3048),'mi':('length',1609.344),
         'g':('mass',.001),'kg':('mass',1),'lb':('mass',.45359237),'oz':('mass',.028349523125),
         'ml':('volume',.001),'l':('volume',1),'s':('time',1),'min':('time',60),'h':('time',3600)}
ZONES = {'london':'Europe/London','nairobi':'Africa/Nairobi','new york':'America/New_York',
         'tokyo':'Asia/Tokyo','utc':'UTC','kampala':'Africa/Kampala','los angeles':'America/Los_Angeles'}


def calculate(expression):
    text=str(expression).strip()
    if not text or len(text)>200: raise ValueError('Enter a calculation up to 200 characters.')
    text=re.sub(r'(\d+(?:\.\d+)?)\s*%\s+of\s+',r'(\1/100)*',text,flags=re.I)
    tree=ast.parse(text.replace('×','*').replace('÷','/').replace('^','**'),mode='eval')
    if sum(1 for _ in ast.walk(tree))>60:raise ValueError('That calculation is too long.')
    def visit(node):
        if isinstance(node,ast.Constant) and type(node.value) in (int,float): value=node.value
        elif isinstance(node,ast.UnaryOp) and isinstance(node.op,(ast.USub,ast.UAdd)):
            value=visit(node.operand)*(-1 if isinstance(node.op,ast.USub) else 1)
        elif isinstance(node,ast.BinOp) and type(node.op) in _OPS:
            a,b=visit(node.left),visit(node.right)
            if isinstance(node.op,ast.Pow) and (abs(b)>12 or abs(a)>1e12):raise ValueError('Exponent is too large.')
            value=_OPS[type(node.op)](a,b)
        else:raise ValueError('Use numbers and arithmetic operators only.')
        if not isinstance(value,(float,int)) or not math.isfinite(value) or abs(value)>1e100:raise ValueError('Result is too large.')
        return value
    return f'{visit(tree.body):g}'


def convert(text, online=False):
    text=str(text).strip()
    if len(text)>200:raise ValueError('Use at most 200 characters.')
    clock=re.fullmatch(r'(\d{1,2})(?::(\d\d))?\s*(am|pm)?\s+(.+?)\s+(?:in|to)\s+(.+)',text,re.I)
    if clock and (clock[4].lower() in ZONES or '/' in clock[4]):
        h,m=int(clock[1]),int(clock[2] or 0); suffix=(clock[3] or '').lower()
        if suffix:
            if not 1<=h<=12:raise ValueError('Use a valid 12-hour time.')
            h=h%12+(12 if suffix=='pm' else 0)
        if h>23 or m>59:raise ValueError('Use a valid time.')
        source=ZoneInfo(ZONES.get(clock[4].lower(),clock[4])); target=ZoneInfo(ZONES.get(clock[5].lower(),clock[5]))
        local=datetime.now(source).replace(hour=h,minute=m,second=0,microsecond=0)
        # Validate ambiguous/nonexistent civil times rather than silently choosing a DST offset.
        if local.replace(fold=0).utcoffset()!=local.replace(fold=1).utcoffset():
            raise ValueError('That local time is ambiguous or skipped by daylight saving today.')
        return local.astimezone(target).strftime('%a %d %b %H:%M %Z')+' (today at source)'
    match=re.fullmatch(r'(-?\d+(?:\.\d+)?)\s*([A-Za-z]+)\s+(?:in|to)\s+([A-Za-z]+)',text,re.I)
    if not match: return calculate(text)
    amount=float(match[1]); a,b=match[2].lower(),match[3].lower()
    if not math.isfinite(amount):raise ValueError('Amount is too large.')
    if a in ('c','f') and b in ('c','f'):
        value=amount if a==b else amount*9/5+32 if a=='c' else (amount-32)*5/9
    elif a in UNITS and b in UNITS and UNITS[a][0]==UNITS[b][0]: value=amount*UNITS[a][1]/UNITS[b][1]
    elif len(a)==len(b)==3 and a.isalpha() and b.isalpha():
        if not online:raise ValueError('Currency conversion needs the online rates button.')
        # Fixed HTTPS host; currency codes are three letters, not a URL supplied by the page.
        with urlopen(f'https://api.frankfurter.dev/v2/rates?base={a.upper()}&quotes={b.upper()}',timeout=8) as response:
            rows=json.loads(response.read(128_000))
        if not isinstance(rows,list) or not rows:raise ValueError('No published rate for that currency pair.')
        row=rows[0]; rate=float(row['rate'])
        if not math.isfinite(rate) or rate<=0:raise ValueError('Invalid exchange rate.')
        return f"{amount*rate:,.2f} {b.upper()} · rate {rate:g}, {row['date']} · Frankfurter (reference rate, not a bank quote)"
    else:raise ValueError('Unsupported or incompatible units.')
    return f'{value:g} {b}'


def launch_target(value):
    value=str(value).strip()
    parts=urlsplit(value)
    if parts.scheme in ('https','http') and parts.hostname and not parts.username and not parts.password:
        if parts.scheme!='https':raise ValueError('Use HTTPS pages.')
        return value
    path=Path(value).expanduser()
    if not path.is_absolute() or not path.exists():raise ValueError('Choose an existing absolute file or folder path, or an HTTPS page.')
    if path.is_file() and path.suffix.lower() not in ('.exe','.lnk'):
        raise ValueError('Workspace files must be applications (.exe or .lnk), not scripts.')
    return str(path)


class PracticalStore:
    def __init__(self,path=None):
        self.path=Path(path or DATA_DIR/'practical.json');self.lock=threading.RLock()
        self.data={'workspaces':[],'saved':[]}
        if self.path.exists():
            loaded=json.loads(self.path.read_text(encoding='utf-8'))
            if not isinstance(loaded,dict):raise ValueError('Invalid practical data file.')
            self.data.update({k:loaded[k] for k in self.data if isinstance(loaded.get(k),list)})

    def save(self,data=None):
        data=self.data if data is None else data
        temporary=self.path.with_suffix('.tmp');self.path.parent.mkdir(parents=True,exist_ok=True)
        temporary.write_text(json.dumps(data,indent=2,ensure_ascii=False),encoding='utf-8');os.replace(temporary,self.path)
        self.data=data

    def remember(self,text):
        text=str(text).strip()
        if not text or len(text)>20000:raise ValueError('Save between 1 and 20,000 characters.')
        with self.lock:
            item={'id':uuid.uuid4().hex,'text':text,'created':datetime.now().isoformat(timespec='seconds')}
            self.save(dict(self.data,saved=(self.data['saved']+[item])[-200:]));return item

    def workspace(self,name,targets):
        name=str(name).strip()
        if not name or len(name)>60 or not isinstance(targets,list) or not 1<=len(targets)<=12:raise ValueError('Name the workspace and choose 1–12 targets.')
        clean=[launch_target(target) for target in targets]
        with self.lock:
            if len(self.data['workspaces'])>=30:raise ValueError('Remove a workspace first (maximum 30).')
            item={'id':uuid.uuid4().hex,'name':name,'targets':clean}
            self.save(dict(self.data,workspaces=self.data['workspaces']+[item]));return item

    def remove(self,kind,ident):
        if kind not in self.data:raise ValueError('Unknown saved category.')
        with self.lock:
            data=dict(self.data);data[kind]=[i for i in self.data[kind] if i['id']!=ident];self.save(data)

    def search(self,query,note,reminders):
        query=str(query).strip().casefold()
        if not query:return []
        rows=[{'source':'Note','text':line} for line in note.splitlines()]
        rows += [{'source':'Reminder','text':i['text'],'id':i['id']} for i in reminders]
        rows += [{'source':'Saved','text':i['text'],'id':i['id']} for i in self.data['saved']]
        return [r for r in rows if all(w in r['text'].casefold() for w in query.split())][:30]

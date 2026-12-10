"""Exercise the real Tools bridge/UI with disposable local data; no capture, mic, AI or app launch."""
import base64
import json
import time
import uuid
from datetime import datetime,timedelta
from verify_character_native import evaluate,DATA

def tools(js):return evaluate(js,'tools')
def wait_for(js):
    deadline=time.monotonic()+5
    while time.monotonic()<deadline:
        value=tools(js)
        if value:return value
        time.sleep(.05)
    raise AssertionError('Timed out: '+js)
def api_call(name,*args):
    tools('window.qaReply=null; window.pywebview.api['+json.dumps(name)+'](...'+json.dumps(args)+').then(r=>window.qaReply=r);true')
    return wait_for('window.qaReply')

evaluate('call("open_tools");true')
time.sleep(.8)
tools('location.reload();true')
time.sleep(1)
assert tools('document.querySelectorAll(".page").length')==10
assert tools('typeof window.pywebview.api.suggest_filename')=='function'
tools('page("capture");$("capture-send").click();true')
assert wait_for('$("status").textContent==="Select a region first."')
tools('page("calculate");$("calculation").value="18% of 4500";$("calculate-local").click();true')
assert wait_for('$("calculate-result").textContent==="810"')
assert api_call('calculate','3pm London in Nairobi',False)['ok']
token='native-tools-'+uuid.uuid4().hex[:8]
tools('$("source").value='+json.dumps(token)+';$("source-save").click();true')
wait_for('!$("source-save").disabled')
rows=api_call('search',token)['value'];assert len(rows)==1 and rows[0]['source']=='Saved'
assert api_call('remove_saved','saved',rows[0]['id'])['ok']
result=api_call('add_workspace','QA workspace',[str(DATA)])
assert result['ok'];assert api_call('remove_saved','workspaces',result['value']['id'])['ok']
due=(datetime.now()+timedelta(days=1)).replace(second=0,microsecond=0).isoformat(timespec='minutes')
result=api_call('add_reminder','QA reminder',due,'daily');assert result['ok']
ident=result['value']['id'];assert api_call('reminder',ident,'pause')['ok'];assert api_call('reminder',ident,'resume')['ok']
assert api_call('reminder',ident,'remove')['ok']
file=api_call('drop_file','example.txt',base64.b64encode(b'File preview words').decode())
assert file['value']['text']=='File preview words'
tools('showFile('+json.dumps(file['value'])+');page("files");true')
assert tools('$("file-text").value')=='File preview words'
# Synthetic in-memory image validates crop math without taking a screenshot of the user.
tools('window.qaCropReady=false;const imageCanvas=document.createElement("canvas");imageCanvas.width=20;imageCanvas.height=20;captureImage=new Image();captureImage.onload=()=>{canvas.width=20;canvas.height=20;applyCrop(2,3,5,6);window.qaCropReady=true;};captureImage.src=imageCanvas.toDataURL("image/png");true')
wait_for('window.qaCropReady');assert tools('$("crop-label").textContent')=='Selected 5 × 6 pixels'
assert tools('cropData.startsWith("data:image/png;base64,")')
assert tools('(()=>{try{applyCrop(NaN,0,5,5);return false;}catch(error){return error.message==="Enter valid region coordinates.";}})()')
assert api_call('agents')['ok']
evaluate('window.updateState({state:"permission_requests",data:{requests:[{id:"qa-question",tool:"AskUserQuestion",cwd:"QA",input:"{}",questions:[{question:"Choose one",options:[{label:"First"},{label:"Second"}]}]}]}});true')
assert evaluate('document.querySelectorAll("#permission-questions input").length')==2
assert evaluate('$("permission-allow").textContent')=='Send answers'
evaluate('window.updateState({state:"permission_requests",data:{requests:[]}});true')
tools('page("text");message("Native Tools checks passed");true')
print('Native Tools passed: 10 panels, real bridge calculation/timezone, saved search, workspace/reminder persistence, file preview, synthetic crop, agent controls and question inputs. No private data sent.')

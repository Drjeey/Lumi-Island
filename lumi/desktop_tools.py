"""User-initiated native selection, capture and dictation helpers. No background reads."""
import base64
import ctypes
import threading
import time
from ctypes import wintypes
user32=ctypes.WinDLL('user32')
user32.GetForegroundWindow.restype=ctypes.c_void_p
user32.SetForegroundWindow.argtypes=[ctypes.c_void_p]
user32.IsWindow.argtypes=[ctypes.c_void_p]


def selection():
    from .pcwatch import _automation
    import comtypes
    try:
        automation=_automation(); focused=automation.GetFocusedElement()
        if not focused or focused.CurrentIsPassword:raise ValueError('Selection is unavailable in password fields.')
        from comtypes.gen import UIAutomationClient as uia
        pattern=focused.GetCurrentPattern(10014).QueryInterface(uia.IUIAutomationTextPattern)
        ranges=pattern.GetSelection()
        text='\n'.join(ranges.GetElement(i).GetText(20000) for i in range(min(ranges.Length,8)))[:20000]
        if not text.strip():raise ValueError('No supported text selection. Copy the text, then paste it into Lumi Tools.')
        return text
    finally:comtypes.CoUninitialize()


def capture_screen():
    from System.Drawing import Bitmap, Graphics, Size
    from System.Drawing.Imaging import ImageFormat
    from System.IO import MemoryStream
    from System.Windows.Forms import SystemInformation
    bounds=SystemInformation.VirtualScreen
    if bounds.Width*bounds.Height>40_000_000:raise ValueError('Desktop is too large to capture. Use a smaller display arrangement.')
    bitmap=Bitmap(bounds.Width,bounds.Height);graphics=Graphics.FromImage(bitmap);stream=MemoryStream()
    try:
        graphics.CopyFromScreen(bounds.X,bounds.Y,0,0,Size(bounds.Width,bounds.Height))
        bitmap.Save(stream,ImageFormat.Png)
        return 'data:image/png;base64,'+base64.b64encode(bytes(stream.ToArray())).decode('ascii')
    finally:stream.Dispose();graphics.Dispose();bitmap.Dispose()


def insert_text(hwnd,text):
    if not hwnd or not user32.IsWindow(hwnd):raise ValueError('The original app is no longer available. Copy the text instead.')
    user32.SetForegroundWindow(hwnd)
    time.sleep(.15)
    if user32.GetForegroundWindow()!=hwnd:raise ValueError('Could not focus the original app. Copy the text instead.')
    from .pcwatch import _automation
    import comtypes
    try:
        element=_automation().GetFocusedElement()
        if not element or element.CurrentIsPassword:raise ValueError('Insertion into a password field is disabled.')
    finally:comtypes.CoUninitialize()
    ULONG_PTR=ctypes.c_size_t
    class KEYBOARD(ctypes.Structure):
        _fields_=[('vk',wintypes.WORD),('scan',wintypes.WORD),('flags',wintypes.DWORD),('time',wintypes.DWORD),('extra',ULONG_PTR)]
    class MOUSE(ctypes.Structure):
        _fields_=[('x',wintypes.LONG),('y',wintypes.LONG),('data',wintypes.DWORD),('flags',wintypes.DWORD),('time',wintypes.DWORD),('extra',ULONG_PTR)]
    class PAYLOAD(ctypes.Union):_fields_=[('keyboard',KEYBOARD),('mouse',MOUSE)]
    class INPUT(ctypes.Structure):_fields_=[('kind',wintypes.DWORD),('payload',PAYLOAD)]
    raw=str(text)[:20000].encode('utf-16-le')
    for start in range(0,len(raw),128):
        if user32.GetForegroundWindow()!=hwnd:raise ValueError('Focus changed; insertion stopped. Some text may have been inserted.')
        batch=[]
        for index in range(start,min(start+128,len(raw)),2):
            unit=int.from_bytes(raw[index:index+2],'little')
            for flags in (4,6):batch.append(INPUT(1,PAYLOAD(keyboard=KEYBOARD(0,unit,flags,0,0))))
        inputs=(INPUT*len(batch))(*batch)
        if ctypes.windll.user32.SendInput(len(inputs),inputs,ctypes.sizeof(INPUT))!=len(inputs):
            raise ValueError('Windows blocked insertion; some text may already have been inserted.')


class Dictation:
    def __init__(self):
        self.stop_event=threading.Event();self.ready=threading.Event();self.thread=None;self.audio=None;self.error=None

    def start(self,device=None):
        if self.thread and self.thread.is_alive():raise ValueError('Dictation is already recording.')
        self.stop_event.clear();self.ready.clear();self.audio=None;self.error=None
        def record():
            try:
                import sounddevice as sd
                import speech_recognition as sr
                frames=[];rate=16000
                with sd.RawInputStream(samplerate=rate,channels=1,dtype='int16',blocksize=1600,device=device) as stream:
                    self.ready.set()
                    for _ in range(600):
                        if self.stop_event.is_set():break
                        data,_=stream.read(1600);frames.append(bytes(data))
                self.audio=sr.AudioData(b''.join(frames),rate,2)
            except Exception as error:self.error=str(error)
            finally:self.ready.set()
        self.thread=threading.Thread(target=record,daemon=True);self.thread.start()

    def stop(self):self.stop_event.set()

    def transcribe(self):
        if not self.thread:raise ValueError('Start recording first.')
        self.stop();self.thread.join(3)
        if self.thread.is_alive():raise ValueError('Microphone is still stopping. Try again.')
        if self.error:
            from .microphone import problem
            raise ValueError(problem())
        if not self.audio or not self.audio.frame_data:raise ValueError('No audio was recorded.')
        import speech_recognition as sr
        recognizer=sr.Recognizer();recognizer.operation_timeout=20
        audio=self.audio;self.audio=None
        return recognizer.recognize_google(audio,endpoint='https://www.google.com/speech-api/v2/recognize')


def outlook_meetings():
    import pythoncom
    pythoncom.CoInitialize()
    try:
        import win32com.client
        from datetime import datetime,timedelta
        import re
        calendar=win32com.client.Dispatch('Outlook.Application').GetNamespace('MAPI').GetDefaultFolder(9)
        items=calendar.Items;items.Sort('[Start]');items.IncludeRecurrences=True
        now=datetime.now();end=now+timedelta(days=7)
        selected=items.Restrict(f"[Start] >= '{now.strftime('%m/%d/%Y %I:%M %p')}' AND [Start] <= '{end.strftime('%m/%d/%Y %I:%M %p')}'")
        result=[]
        for item in selected:
            links=re.findall(r'https://[^\s<>"\)]+',str(item.Body or ''))
            from urllib.parse import urlsplit
            def allowed(link):
                host=(urlsplit(link).hostname or '').lower()
                return any(host==base or host.endswith('.'+base) for base in ('teams.microsoft.com','teams.live.com','zoom.us','meet.google.com'))
            join=next((link.rstrip('.,;') for link in links if allowed(link)),'')
            result.append({'title':str(item.Subject)[:200],'starts_at':item.Start.timestamp(),'join':join})
            if len(result)>=30:break
        return result
    finally:pythoncom.CoUninitialize()

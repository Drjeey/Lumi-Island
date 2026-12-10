"""Measure the isolated native QA app; does not change system scaling/settings."""
import json
import time
from verify_character_native import DATA, evaluate

def command(action):
    ident=time.time_ns()
    (DATA/'command.json').write_text(json.dumps({'id':ident,'action':action}),encoding='utf-8')
    deadline=time.monotonic()+15
    while time.monotonic()<deadline:
        try:
            result=json.loads((DATA/'result.json').read_text(encoding='utf-8'))
            if result.get('id')==ident:return result['result']
        except (OSError,ValueError):pass
        time.sleep(.05)
    raise RuntimeError('QA app did not answer measurement request')

evaluate('endPreview(); hideCard(); previewing=true; lumiState.reset(); applyPrefs({motion:"full",lumi_idle:"always"}); true')
command('profile')
results={}
for name, setup in {
    'idle':'lumiState.setAmbient("idle");',
    'dancing':'lumiState.setAmbient("dance");',
    'hidden':'window.updateState({state:"visibility",data:{hidden:true}});',
    'expanding':'window.updateState({state:"visibility",data:{hidden:false}});window.qaExpanding=setInterval(()=>{setIslandState(state==="dashboard"?"idle":"dashboard");trackHitAreas(400);},700);'
}.items():
    evaluate(setup+' true')
    time.sleep(.5)
    results[name]=command('performance')
evaluate('clearInterval(window.qaExpanding); setIslandState("idle"); lumiState.setAmbient("idle"); previewing=false; syncAmbient(); true')
(DATA/'performance.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
print(json.dumps(results,indent=2))

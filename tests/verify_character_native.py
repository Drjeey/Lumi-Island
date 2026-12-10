"""White-box checks against the real window started by run_character.py."""
import json
import time
from pathlib import Path

DATA=Path(__file__).resolve().parents[1]/'.runtime'/'character-qa'
sequence=time.time_ns()
def evaluate(js, window='island'):
    global sequence
    sequence+=1
    (DATA/'command.json').write_text(json.dumps({'id':sequence,'js':js,'window':window}),encoding='utf-8')
    deadline=time.monotonic()+10
    while time.monotonic()<deadline:
        try:
            response=json.loads((DATA/'result.json').read_text(encoding='utf-8'))
            if response.get('id')==sequence:return response.get('result')
        except (OSError,ValueError):pass
        time.sleep(.05)
    raise RuntimeError('Native window did not answer')

if __name__=='__main__':
    evaluate('hideCard(); endPreview(); lumiState.reset(); true')
    names=evaluate('Object.keys(LUMI_EMOTIONS)')
    for name in names:
        evaluate(f'lumiState.react({json.dumps(name)},true); true')
        time.sleep(.32)
        result=evaluate('({emotion:dom.lumi.dataset.emotion, eyes:getComputedStyle($("eye-l")).transform, mouth:document.querySelector(".expression-mouth").getAttribute("d")})')
        assert result['emotion']==name,result
        assert 'NaN' not in str(result),result
    evaluate('lumiState.react("sleepy",true); true')
    time.sleep(.35)
    assert evaluate('getComputedStyle(document.querySelector(".eye-open")).opacity')=='1'
    assert evaluate('getComputedStyle(document.querySelector(".eye-closed")).opacity')=='0'
    evaluate('lumiState.react("happy",true); true')
    time.sleep(.35)
    assert evaluate('getComputedStyle(document.querySelector(".mouth-depth")).opacity')=='0'
    evaluate('lumiState.react("affectionate",true); true')
    time.sleep(.35)
    assert evaluate('getComputedStyle(document.querySelector(".eye-happy")).opacity')=='1'
    evaluate('lumiState.react("waking",true); lumiState.setActivity("replying"); true')
    assert evaluate('lumiState.snapshot().shown')=='replying'
    evaluate('lumiState.reset(); applyPrefs({motion:"off"}); lumiState.react("excited",true); true')
    assert evaluate('getComputedStyle(dom.lumiBody).animationName')=='none'
    evaluate('lumiState.reset(); lumiState.setActivity("speaking"); true')
    assert evaluate('dom.lumi.dataset.emotion')==''
    for skin in ['classic','pixel','star','cat','jumper']:
        evaluate(f'applyPrefs({{skin:{json.dumps(skin)}}}); true')
        assert evaluate('dom.lumi.getBoundingClientRect().width')==60
    evaluate('lumiState.reset(); applyPrefs({skin:"classic",motion:"full"}); previewing=true; setIslandState("idle"); true')
    for zoom in [1,1.25,1.5]:
        evaluate(f'document.body.style.zoom={zoom}; trackHitAreas(400); true')
        time.sleep(.45)
        bounds=evaluate('({l:dom.lumi.getBoundingClientRect().left,r:dom.lumi.getBoundingClientRect().right,w:window.innerWidth})')
        assert bounds['l']>=0 and bounds['r']<=bounds['w'],bounds
    # The native pointer watcher normally closes an unattended dashboard after 600 ms.
    # Hold it while checking expansion, so collapse cannot race the assertion.
    evaluate('document.body.style.zoom=""; pinned.add("dashboard"); clearTimeout(collapseTimer); setIslandState("dashboard"); trackHitAreas(500); true')
    settled=False
    deadline=time.monotonic()+3
    while time.monotonic()<deadline:
        settled=evaluate('state === "dashboard" && !transitionHitBounds(dom.island).changing')
        if settled:break
        time.sleep(.05)
    assert settled, evaluate('({state,bounds:transitionHitBounds(dom.island)})')
    bounds=evaluate('({inner:transitionHitBounds(dom.island).inner,live:dom.island.getBoundingClientRect().toJSON()})')
    assert abs(bounds['inner']['w']-bounds['live']['width'])<.1,bounds
    assert abs(bounds['inner']['h']-bounds['live']['height'])<.1,bounds
    evaluate('pinned.delete("dashboard");setIslandState("idle"); previewing=false; true')
    evaluate('lumiState.reset(); applyPrefs({skin:"classic",motion:"full"}); hideCard(); true')
    print(f'Native checks passed: {len(names)} poses, sleepy/smile/affectionate styling, waking interruption, reduced motion, voice handoff, five skins at 60px, CSS zoom 100/125/150%, settled resize geometry.')

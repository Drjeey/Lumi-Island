/* A small facial rig and quiet behavior policy. No frame loop outside pose transitions. */
(function(root) {
    // eye L/R aperture, brow L/R angle, mouth bend/open, tilt, blush, duration, accent
    const POSES = {
        relaxed: [1,1,0,0,0,0,0,.12,2200,''],
        happy: [.75,.75,-8,8,4,1,-2,.5,1800,'spark'],
        excited: [1.2,1.2,-14,14,4,4,-3,.55,1800,'spark'],
        curious: [1.12,.86,-14,4,0,1,7,.15,2200,'question'],
        sleepy: [.55,.58,7,-7,0,0,-3,.1,3000,''],
        sleeping: [.08,.08,0,0,1,0,-3,.12,5000,'sleep'],
        dreaming: [.1,.08,-3,3,3,0,-3,.3,3200,'sleep'],
        waking: [.35,.85,-9,6,0,3,2,.12,2000,''],
        surprised: [1.32,1.32,-18,18,0,4,0,.15,1400,'pulse'],
        shocked: [1.4,1.3,-22,22,-1,5,-5,.08,1700,'pulse'],
        confused: [.55,1.06,15,12,-1,1,-8,.1,2200,'question'],
        sad: [.6,.6,-16,16,-3,0,3,.16,2400,'tear'],
        disappointed: [.45,.6,-12,12,-2,0,5,.1,2200,''],
        frustrated: [.6,.6,18,-18,-1,1,-3,.25,1600,'sweat'],
        shy: [.7,.75,-5,5,2,0,6,.8,2200,''],
        embarrassed: [.65,.85,-10,-2,0,1,8,.9,2100,'sweat'],
        proud: [.8,.8,0,0,3,0,-5,.35,2000,'spark'],
        confident: [.8,.66,6,-8,2,0,-6,.2,2000,''],
        affectionate: [.65,.65,-9,9,4,0,4,.7,2400,'heart'],
        playful: [1,.72,-8,-4,3,2,-7,.45,1800,'spark'],
        mischievous: [.7,.5,12,-12,2,0,6,.3,2100,''],
        stretch: [.4,.4,-5,5,1,3,-4,.2,2400,''],
        roll: [1,.7,-10,3,3,1,8,.4,2000,'spark']
    };
    const ALIASES = { idle:'relaxed', break:'relaxed', love:'affectionate', giggle:'excited', wink:'mischievous',
        success:'proud', celebrate:'excited', greet:'happy', puzzled:'confused', yawn:'sleepy', notice:'curious' };

    function createCharacterRig({container, reduced, changed}) {
        const face = container.querySelector('#lumi-face');
        const ns = 'http://www.w3.org/2000/svg';
        const features = document.createElementNS(ns, 'g');
        features.id = 'lumi-expression';
        features.innerHTML = '<path class="brow brow-l" d="M18 12 Q21 11 24 12"/><path class="brow brow-r" d="M36 12 Q39 11 42 12"/><path class="expression-mouth" d="M27.5 34 Q30 35 32.5 34"/><ellipse class="mouth-depth" cx="30" cy="34.5" rx="2" ry="0.55"/>';
        face.insertBefore(features, face.querySelector('#lumi-accessory'));
        const accent = document.createElement('div');
        accent.id = 'lumi-accent'; accent.setAttribute('aria-hidden', 'true');
        for (let i=0;i<3;i++) { const part=document.createElement('i'); part.style.setProperty('--i',i); accent.append(part); }
        container.append(accent);
        let frame = null, pose = POSES.relaxed.slice(), last = '', generation=0;
        function draw(values) {
            const props=['--eye-l','--eye-r','--brow-l','--brow-r','--mouth-bend','--mouth-open','--face-tilt','--blush'];
            props.forEach((key,i)=>container.style.setProperty(key, values[i] + (i===2||i===3||i===6 ? 'deg':'')));
            const mouth=features.querySelector('.expression-mouth');
            mouth.setAttribute('d',`M27.5 34 Q30 ${34+values[4]*.5} 32.5 34`);
            mouth.style.opacity=values[5]>1.5 ? '0' : '1';
            features.querySelector('.mouth-depth').style.opacity=values[5]>1.5 ? '1' : '0';
        }
        return {
            show(state) {
                const name=POSES[state] ? state : ALIASES[state];
                cancelAnimationFrame(frame); frame=null; generation++;
                container.dataset.emotion=name || '';
                container.dataset.accent='';
                if (!name) { last=''; return; } // voice/activity/seasonal poses keep their own rig
                const target=POSES[name];
                if (last !== state && !reduced()) {
                    container.dataset.accent=target[9];
                    const symbols={spark:'✦',heart:'♥',question:'?',sleep:'z',tear:'•',sweat:'•',pulse:'·'};
                    [...accent.children].forEach(el=>el.textContent=symbols[target[9]] || '');
                }
                last=state;
                const start=performance.now(), from=pose.slice(), id=generation;
                const step=now=>{
                    if(id!==generation) return;
                    const t=reduced()?1:Math.min(1,(now-start)/280), eased=1-(1-t)**3;
                    pose=from.map((value,i)=>i<8 ? value+(target[i]-value)*eased : target[i]); draw(pose);
                    if(t<1) frame=requestAnimationFrame(step); else frame=null;
                };
                step(start); changed();
            },
            dispose(){generation++;cancelAnimationFrame(frame);features.remove();accent.remove();}
        };
    }

    function createCharacterBehavior(options) {
        const now=options.now || (()=>performance.now()), random=options.random || Math.random;
        let lastInput=now(), lastPlay=-Infinity, last='', sleepStage=0;
        function attention(){
            lastInput=now();
            if(sleepStage && options.allowed()) { sleepStage=0; options.react('waking',true); return true; }
            sleepStage=0; return false;
        }
        function tick(){
            if(!options.allowed()) return;
            const quiet=now()-lastInput;
            if(quiet>180000 && sleepStage<2){sleepStage=2;options.react('sleeping',true);return;}
            if(quiet>150000 && sleepStage<1){sleepStage=1;options.react('sleepy',true);return;}
            if(sleepStage===2 && now()-lastPlay>45000){lastPlay=now();options.react('dreaming',true);return;}
            if(sleepStage) return;
            const calm=options.personality()==='calm';
            if(now()-lastPlay<(calm?90000:35000) || random()>.5) return;
            const pool=options.personality()==='cheeky' ? ['curious','mischievous','confident','stretch'] : ['curious','relaxed','stretch','playful'];
            if(random()<.06) pool.push('roll');
            const choices=pool.filter(name=>name!==last);
            last=choices[Math.floor(random()*choices.length)];lastPlay=now();options.react(last,true);
        }
        return {attention,tick,snapshot:()=>({sleepStage,lastInput,last})};
    }
    root.LUMI_EMOTIONS=POSES;
    root.createCharacterRig=createCharacterRig;
    root.createCharacterBehavior=createCharacterBehavior;
    if(typeof module!=='undefined') module.exports={POSES,createCharacterBehavior};
})(typeof window!=='undefined'?window:globalThis);

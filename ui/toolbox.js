const $=id=>document.getElementById(id), api=()=>window.pywebview.api;
let provider='',fileImage=null,renameToken=null,captureImage=null,cropData=null,initialFileSeen=false;
function message(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
async function rpc(method,...args){
    message('Working…');
    try{const result=await api()[method](...args);if(!result.ok)throw Error(result.error);message('');return result.value;}
    catch(error){message(error.message,true);throw error;}
}
function click(id,fn){$(id).addEventListener('click',async()=>{const button=$(id);button.disabled=true;try{await fn();}catch(error){message(error.message,true);}finally{button.disabled=false;}});}
function page(name){window.showPage(name);}
$('text-action').addEventListener('change',()=>$('language').hidden=$('text-action').value!=='translate');
function item(title,body){const box=document.createElement('div');box.className='tool-item';const head=document.createElement('h3');head.textContent=title;const text=document.createElement('p');text.textContent=body;box.append(head,text);return box;}
function button(label,fn){const b=document.createElement('button');b.className='btn';b.type='button';b.textContent=label[0].toUpperCase()+label.slice(1);b.addEventListener('click',async()=>{b.disabled=true;try{await fn();}catch(error){message(error.message,true);}finally{b.disabled=false;}});return b;}
window.receiveSelection=text=>{$('source').value=text;page('text');};
async function refresh(){const data=await rpc('init');provider=data.provider;$('source').value||=data.initial||'';if(data.file&&!initialFileSeen){showFile(data.file);page('files');initialFileSeen=true;}$('shortcut-consent').checked=data.shortcuts;document.querySelectorAll('.destination').forEach(el=>el.textContent=`Send only when ready. Content goes to ${provider}, chosen under AI and voice.`);renderWorkspaces(data.workspaces);renderDeadlines(data.deadlines);renderReminders(data.reminders);return data;}
click('text-send',async()=>{$('text-result').textContent=await rpc('text_help',$('source').value,$('text-action').value,$('language').value);});
click('source-quiz',async()=>{if(!$('source').value.trim())throw Error('Paste your notes first.');await rpc('quiz_on_island',$('source').value);message('Your quiz is ready on the island.');});
click('source-save',()=>rpc('save',$('source').value));click('text-copy',()=>rpc('copy',$('text-result').textContent));
click('shortcut-save',()=>rpc('enable_shortcuts',$('shortcut-consent').checked));
click('calculate-local',async()=>{$('calculate-result').textContent=await rpc('calculate',$('calculation').value,false);});
click('calculate-rates',async()=>{$('calculate-result').textContent=await rpc('calculate',$('calculation').value,true);});
click('calculate-copy',()=>rpc('copy',$('calculate-result').textContent));
click('dictation-start',async()=>{message(await rpc('start_dictation'));});
window.finishDictation=async()=>{page('dictation');try{$('dictation-text').value=await rpc('stop_dictation');}catch(_){};};
click('dictation-stop',window.finishDictation);click('dictation-copy',()=>rpc('copy',$('dictation-text').value));
click('dictation-insert',()=>rpc('insert_dictation',$('dictation-text').value));
function showFile(value){if(!value)return;fileImage=value.image;$('file-name').textContent=value.name;$('rename-name').value=value.name;$('file-text').value=value.text;$('file-image').hidden=!fileImage;if(fileImage)$('file-image').src=fileImage;renameToken=null;$('rename-confirm').hidden=true;}
window.receiveFile=value=>{showFile(value);page('files');};
click('file-pick',async()=>showFile(await rpc('choose_file')));
for(const kind of ['summarize','explain'])click('file-'+kind,async()=>{$('file-result').textContent=fileImage?await rpc('image_help',fileImage,kind==='summarize'?'Summarize this image.':'Explain this image.'):await rpc('text_help',$('file-text').value,kind);});
click('file-copy',()=>rpc('copy',$('file-text').value));
click('rename-suggest',async()=>{$('rename-name').value=await rpc('suggest_filename',$('file-text').value,$('file-name').textContent);});
click('rename-preview',async()=>{const preview=await rpc('preview_rename',$('rename-name').value);renameToken=preview.token;$('rename-details').textContent=`From: ${preview.before}\nTo: ${preview.after}`;$('rename-confirm').hidden=false;});
click('rename-confirm',async()=>{if(!renameToken)return;message('Renamed to '+await rpc('rename_file',renameToken));renameToken=null;$('rename-confirm').hidden=true;});
async function fileBytes(file){if(file.size>10000000)throw Error('Choose a file under 10 MB.');const data=new Uint8Array(await file.arrayBuffer());let raw='';for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192));return btoa(raw);}
document.addEventListener('dragover',e=>e.preventDefault());document.addEventListener('drop',e=>e.preventDefault());
$('file-drop').addEventListener('dragover',e=>{$('file-drop').classList.add('over');});
$('file-drop').addEventListener('dragleave',()=> $('file-drop').classList.remove('over'));
$('file-drop').addEventListener('drop',async e=>{e.preventDefault();$('file-drop').classList.remove('over');try{if(e.dataTransfer.files.length!==1)throw Error('Drop one file at a time.');const file=e.dataTransfer.files[0];showFile(await rpc('drop_file',file.name,await fileBytes(file)));}catch(error){message(error.message,true);}});
function renderWorkspaces(rows){$('workspace-list').replaceChildren();for(const row of rows){const box=item(row.name,row.targets.join('\n'));box.append(button('Launch these targets',()=>rpc('launch_workspace',row.id)),button('Remove',async()=>{await rpc('remove_saved','workspaces',row.id);await refresh();}));$('workspace-list').append(box);}}
for(const [id,folder] of [['workspace-app',false],['workspace-folder',true]])click(id,async()=>{const target=await rpc('pick_target',folder);if(target)$('workspace-targets').value+=($('workspace-targets').value?'\n':'')+target;});
click('workspace-save',async()=>{await rpc('add_workspace',$('workspace-name').value,$('workspace-targets').value.split('\n').map(x=>x.trim()).filter(Boolean));await refresh();});
click('meetings-refresh',async()=>{const meetings=await rpc('meetings');$('meeting-list').replaceChildren();if(!meetings.length)$('meeting-list').textContent='No upcoming meetings in the next seven days.';for(const meeting of meetings){const box=item(meeting.title,new Date(meeting.starts_at*1000).toLocaleString([],{weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}));const countdown=document.createElement('p');countdown.dataset.countdown=meeting.starts_at;box.append(countdown);if(meeting.join){const link=document.createElement('p');link.textContent=meeting.join;box.append(link,button('Join meeting',()=>rpc('join_meeting',meeting.join)));}$('meeting-list').append(box);}countdowns();});
function countdowns(){document.querySelectorAll('[data-countdown]').forEach(el=>{const minutes=Math.ceil((+el.dataset.countdown*1000-Date.now())/60000);el.textContent=minutes<=0?'Starting now or already started':minutes<60?`Starts in ${minutes} min`:minutes<1440?`Starts in ${Math.floor(minutes/60)} h ${minutes%60} min`:`Starts in ${Math.round(minutes/1440)} day${minutes<2160?'':'s'}`;});}setInterval(countdowns,1000);
click('saved-search',async()=>{const rows=await rpc('search',$('saved-query').value);$('saved-list').replaceChildren();if(!rows.length)$('saved-list').textContent='No matching saved items.';for(const row of rows){const box=item(row.source,row.text);box.append(button('Copy',()=>rpc('copy',row.text)));if(row.source==='Saved')box.append(button('Remove',async()=>{await rpc('remove_saved','saved',row.id);$('saved-search').click();}));$('saved-list').append(box);}});
click('reminder-add',async()=>{await rpc('add_reminder',$('reminder-text').value,$('reminder-date').value,$('reminder-repeat').value);await refresh();});
function renderDeadlines(rows){$('deadline-list').replaceChildren();if(!rows.length)$('deadline-list').textContent='No deadlines yet.';for(const row of rows){const [y,m,d]=row.date.split('-').map(Number);const box=item(row.title,new Date(y,m-1,d).toLocaleDateString([],{weekday:'short',day:'numeric',month:'short',year:'numeric'}));box.append(button('Done',async()=>{await rpc('remove_deadline',row.id);renderDeadlines(await rpc('deadlines'));}));$('deadline-list').append(box);}}
click('deadline-add',async()=>{if(!$('deadline-date').value)throw Error('Choose the day it is due.');await rpc('add_deadline',$('deadline-title').value,$('deadline-date').value);$('deadline-title').value='';renderDeadlines(await rpc('deadlines'));});
function renderReminders(rows){$('reminder-list').replaceChildren();for(const row of rows){const box=item(row.text,`${new Date(row.due*1000).toLocaleString()} · ${row.repeat||'once'}${row.paused?' · paused':''}`);for(const action of ['done','skip','snooze',row.paused?'resume':'pause','remove'])box.append(button(action,async()=>{await rpc('reminder',row.id,action,+$('snooze-minutes').value);await refresh();}));$('reminder-list').append(box);}}
click('agents-refresh',async()=>{const state=await rpc('agents');$('agent-list').replaceChildren();for(const row of state.sessions){const pending=state.requests.some(r=>r.session_id&&r.session_id===row.chat_id);const box=item(row.agent_name,`${row.title}\n${pending?'Waiting for you':row.status==='running'?'Working':row.status}`);box.append(button('Show on island',()=>rpc('show_agent',row.id)));if(row.chat_id)box.append(button('Resume in a new terminal',()=>rpc('resume_agent',row.id)));$('agent-list').append(box);}for(const request of state.requests){const box=item('Waiting for you',request.tool+' · '+request.cwd);box.append(button('Review on island',()=>rpc('show_agent','')));$('agent-list').append(box);}});
const canvas=$('capture-preview'),context=canvas.getContext('2d');let cropStart=null;
function applyCrop(x,y,w,h){if(!captureImage)return;if(![x,y,w,h].every(Number.isFinite))throw Error('Enter valid region coordinates.');x=Math.max(0,Math.round(x));y=Math.max(0,Math.round(y));w=Math.min(Math.round(w),captureImage.width-x);h=Math.min(Math.round(h),captureImage.height-y);if(w<1||h<1)throw Error('Select a non-empty region.');const out=document.createElement('canvas');out.width=w;out.height=h;out.getContext('2d').drawImage(captureImage,x,y,w,h,0,0,w,h);cropData=out.toDataURL('image/png');$('crop-preview').src=cropData;$('crop-preview').hidden=false;$('crop-label').textContent=`Selected ${w} × ${h} pixels`;context.drawImage(captureImage,0,0,canvas.width,canvas.height);context.strokeStyle='#4C8DFF';context.lineWidth=2;context.strokeRect(x*canvas.width/captureImage.width,y*canvas.height/captureImage.height,w*canvas.width/captureImage.width,h*canvas.height/captureImage.height);}
click('capture-start',async()=>{const data=await rpc('capture');captureImage=new Image();captureImage.onload=()=>{canvas.width=Math.min(1200,captureImage.width);canvas.height=Math.round(captureImage.height*canvas.width/captureImage.width);context.drawImage(captureImage,0,0,canvas.width,canvas.height);canvas.dataset.ready='1';cropData=null;$('crop-preview').hidden=true;};captureImage.src=data;});
canvas.addEventListener('pointerdown',e=>{if(!captureImage)return;const r=canvas.getBoundingClientRect();cropStart=[(e.clientX-r.left)*captureImage.width/r.width,(e.clientY-r.top)*captureImage.height/r.height];canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointerup',e=>{if(!captureImage||!cropStart)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*captureImage.width/r.width,y=(e.clientY-r.top)*captureImage.height/r.height;try{applyCrop(Math.min(x,cropStart[0]),Math.min(y,cropStart[1]),Math.abs(x-cropStart[0]),Math.abs(y-cropStart[1]));}catch(error){message(error.message,true);}cropStart=null;});
click('crop-apply',()=>applyCrop(+$('crop-x').value,+$('crop-y').value,+$('crop-w').value,+$('crop-h').value));
click('capture-send',async()=>{if(!cropData)throw Error('Select a region first.');$('capture-result').textContent=await rpc('image_help',cropData,$('capture-question').value);});
// The AI chosen on another page, or a deadline added on the island, shows as soon as a page is opened
window.addEventListener('lumi-page',async()=>{if(!window.pywebview?.api?.init)return;const reply=await api().init();if(!reply.ok)return;const data=reply.value;document.querySelectorAll('.destination').forEach(el=>el.textContent=`Send only when ready. Content goes to ${data.provider}, chosen under AI and voice.`);renderDeadlines(data.deadlines);renderReminders(data.reminders);});
// --- Google Calendar and Gmail ---
function showGoogle(status){
    $('calendar-state').textContent=status.calendar?'Connected. Meetings come from Google Calendar.':'Not connected.';
    $('calendar-form').hidden=status.calendar;$('calendar-disconnect').hidden=!status.calendar;
    $('mail-setup').hidden=!!status.mail;$('mail-actions').hidden=!status.mail;
    $('mail-state').textContent=status.mail?`Connected to ${status.mail}.`:'';
    if(!status.mail)$('mail-list').replaceChildren();
}
async function showMail(){const mail=await rpc('unread_mail');$('mail-list').replaceChildren(...mail.items.map(m=>item(m.sender,m.subject+(m.when?'\n'+new Date(m.when*1000).toLocaleString():''))));message(mail.count?`${mail.count} unread`+(mail.count>mail.items.length?`, newest ${mail.items.length} shown`:''):'Nothing new.');}
click('calendar-connect',async()=>{showGoogle(await rpc('connect_calendar',$('calendar-url').value));$('calendar-url').value='';$('meetings-refresh').click();});
click('calendar-disconnect',async()=>{showGoogle(await rpc('disconnect_calendar'));$('meeting-list').replaceChildren();});
click('calendar-help',()=>rpc('open_google','calendar'));click('mail-help',()=>rpc('open_google','app_password'));click('mail-open',()=>rpc('open_google','mail'));
click('mail-connect',async()=>{showGoogle(await rpc('connect_mail',$('mail-address').value,$('mail-password').value));$('mail-password').value='';await showMail();});
click('mail-disconnect',async()=>{showGoogle(await rpc('disconnect_mail'));});
click('mail-refresh',showMail);
window.addEventListener('lumi-page',async event=>{if(!['meetings','email'].includes(event.detail)||!window.pywebview?.api?.google_status)return;const reply=await api().google_status();if(reply.ok)showGoogle(reply.value);});
async function init(){try{const data=await refresh();const google=await api().google_status();if(google.ok)showGoogle(google.value);if(data.dictation_pending){page('dictation');if(data.dictation_stopped)await window.finishDictation();else message('Recording — release Ctrl+Alt+D or choose Stop & transcribe.');}}catch(_){}}if(window.pywebview)init();else window.addEventListener('pywebviewready',init);

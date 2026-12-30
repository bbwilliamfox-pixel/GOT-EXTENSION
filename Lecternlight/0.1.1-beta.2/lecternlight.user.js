// ==UserScript==
// @name         Lecternlight
// @namespace    fox.crystal.lecternlight
// @version      0.1.1-beta.2
// @description  Lean native YouTube QoL controls; optional local study (experimental beta)
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @match        https://youtube.com/*
// @run-at       document-idle
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_setClipboard
// ==/UserScript==
'use strict';
(function(){
const ID=/^[A-Za-z0-9_-]{11}$/;
const MAX_VISIBLE_SEGMENTS=100,MAX_CAPTURE_SEGMENTS=12000,MAX_TRANSCRIPT_TEXT=1500000;
const DEFAULTS=Object.freeze({enabled:false,home:true,related:true,shorts:true,comments:false,end:false,previews:true,keyboard:false});
function route(href){
 try {const u=new URL(href);if(u.protocol!=='https:'||!['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname))return{kind:'outside',id:null};
 const v=u.searchParams.get('v'); if(u.pathname==='/watch'&&ID.test(v||''))return{kind:'watch',id:v}; if(u.pathname.startsWith('/shorts'))return{kind:'shorts',id:null};if(u.pathname==='/')return{kind:'home',id:null};return{kind:'other',id:null};}catch{return{kind:'outside',id:null};}
}
function nextRate(value,delta){return Math.min(4,Math.max(.25,Math.round(((Number.isFinite(value)?value:1)+delta)*100)/100));}
function seekTarget(current,delta,duration,ranges){
 if(!Number.isFinite(current)||!Number.isFinite(delta))return null;
 const clean=(ranges||[]).filter(x=>Array.isArray(x)&&Number.isFinite(x[0])&&Number.isFinite(x[1])&&x[1]>=x[0]);
 if(clean.length){let r=clean.find(x=>current>=x[0]&&current<=x[1]);if(!r)return null;return Math.min(r[1],Math.max(r[0],current+delta));}
 return Number.isFinite(duration)&&duration>0?Math.min(duration,Math.max(0,current+delta)):null;
}
function pickCandidate(candidates){const good=(candidates||[]).filter(x=>x.visible&&x.ready&&!x.ad);return good.length===1?good[0]:null;}
function parseTime(s){let a=String(s).trim().split(':');if(!/^\d+$/.test(a[0])||![2,3].includes(a.length)||!a.slice(1).every(x=>/^\d{2}$/.test(x)&&+x<60))return null;let t=a.reduce((acc,x)=>acc*60+Number(x),0);return Number.isSafeInteger(t)?t:null;}
function validSegments(rows){if(!Array.isArray(rows)||!rows.length)return null;let prev=-1,out=[];for(const r of rows){const seconds=parseTime(r.stamp);let text=typeof r.text==='string'?r.text.trim():'';if(seconds===null||seconds<prev||!text)return null;prev=seconds;out.push({stamp:String(r.stamp).trim(),seconds,text});}return out;}
function settings(raw){let s={...DEFAULTS};for(const k in s)if(typeof raw?.[k]==='boolean')s[k]=raw[k];return s;}
function transcriptText(record,timestamps){let header=['Title: '+(record.title||'Unknown title'),'URL: https://www.youtube.com/watch?v='+record.id,'Channel: '+(record.channel||'Unknown'),'Language: '+(record.language||'Unknown'),'Source: visible native YouTube transcript; completeness not independently verified.',''];return header.concat(record.segments.map(s=>(timestamps?s.stamp+' ':'')+s.text)).join('\n');}
function makeNote(videoId,seconds,body,id){if(!ID.test(videoId||'')||!Number.isFinite(seconds)||seconds<0||typeof body!=='string'||!body.trim()||body.trim().length>12000||typeof id!=='string'||!id)return null;return{id,videoId,seconds:Math.floor(seconds),text:body.trim()};}
const api={route,nextRate,seekTarget,pickCandidate,parseTime,validSegments,settings,transcriptText,makeNote};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}

if(window.top!==window.self||route(location.href).kind==='outside'||document.getElementById('lecternlight-dock'))return;
const storeGet=(key,d)=>{try{return typeof GM_getValue==='function'?GM_getValue(key,d):d}catch{return d}};
const storeSet=(key,value)=>{try{if(typeof GM_setValue!=='function')return false;GM_setValue(key,value);return true}catch{return false}};
const haveStore=typeof GM_getValue==='function'&&typeof GM_setValue==='function';
let prefs=settings(storeGet('lecternlight.settings.v1',{}));
let notes=[],notesLoaded=false,notesWriteSafe=true;
function ensureNotes(){if(notesLoaded)return;notesLoaded=true;if(!haveStore)return;try{const saved=GM_getValue('lecternlight.notes.v1',[]);if(!Array.isArray(saved)||saved.length>500||saved.some(n=>!makeNote(n?.videoId,n?.seconds,n?.text,n?.id))){notesWriteSafe=false;return}notes=saved.slice()}catch{notesWriteSafe=false}}
let active=route(location.href),generation=0,open='',draft='',message='',record=null,recordOwner=null,staleTranscript=null,blockedPanel=null,lastPanel=null,working=false,query='',timestamps=true,disposed=false,boundMedia=null,anchorId=null,anchorTries=0,segmentOffset=0,needsPanelReopen=false;
const host=document.createElement('aside');host.id='lecternlight-dock';host.setAttribute('aria-label','Lecternlight tools');host.style.cssText='display:block;box-sizing:border-box;max-width:100%;min-width:0;margin:8px auto;z-index:auto;';
const shadow=host.attachShadow({mode:'open'});const sheet=document.createElement('style');sheet.textContent=":host{color-scheme:dark;font:14px system-ui;color:#e4e8ec;text-align:left}\n*{box-sizing:border-box} button,input,textarea{font:inherit}\n.shell{background:#20262d;color:#edf0f2;border:1px solid #485461;border-radius:10px;padding:8px;max-width:100%;overflow:hidden}\n.bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}\nbutton{padding:8px 12px;border:1px solid #526171;border-radius:7px;background:#2d3944;color:#f1f3f5;min-height:44px;cursor:pointer;max-width:100%}\nbutton:hover{background:#3c4e5b}button:disabled{opacity:.55;cursor:default}\nbutton[aria-pressed=true]{background:#446457;color:white;border-color:#85b6a0}\nbutton:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #a4d5ea;outline-offset:2px}\n.brand{font-weight:700;letter-spacing:.02em;padding:0 6px}.status{font-size:.78rem;line-height:1.45;color:#cad2da;margin:7px 3px 0;overflow-wrap:anywhere}.panel{margin:8px 0 1px;padding:10px;border-top:1px solid #485461;display:grid;gap:10px}.panel h2{font-size:1rem;margin:0}.panel p{line-height:1.45;margin:0;font-size:.9rem}.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}label{display:flex;gap:9px;align-items:center;min-height:44px}input[type=checkbox]{width:20px;height:20px;accent-color:#91bba4}input[type=search],textarea{background:#141a20;border-radius:6px;border:1px solid #627282;color:white;padding:10px;min-width:0;width:100%}.segments{max-height:40vh;overflow:auto;display:grid;gap:5px;border-top:1px solid #47535f;padding-top:6px}.segments button{text-align:left;overflow-wrap:anywhere;background:#242d35}.note{display:flex;align-items:flex-start;gap:8px;border-top:1px solid #47535f;padding-top:8px;overflow-wrap:anywhere}.note p{white-space:pre-wrap;flex:1;min-width:0}.hint{color:#c0cbd5;font-size:.8rem}.inlineStatus{font-size:.8rem;color:#d1e7ce}.labels{display:flex;gap:8px;flex-wrap:wrap}.labels label{min-width:140px}\n@media(max-width:500px){button{min-height:48px;padding:7px 10px}.brand{width:100%}.panel{padding:8px 2px}.row{gap:6px}.segments{max-height:32vh}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}\n";
const shell=document.createElement('div');shell.className='shell';shadow.append(sheet,shell);
const focusSheet=document.createElement('style');focusSheet.id='lecternlight-focus-style';
const selectors={
 home:'ytd-browse[page-subtype="home"] ytd-rich-grid-renderer,ytd-browse[page-subtype="home"] #contents.ytd-rich-grid-renderer,ytm-browse[page-subtype="home"] ytm-rich-grid-renderer',
 related:'ytd-watch-flexy #related,ytm-watch .related-chips-slot-wrapper,ytm-watch ytm-watch-next-secondary-results-renderer',
 shorts:'ytd-reel-shelf-renderer,ytm-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],ytd-guide-entry-renderer a[href="/shorts"],ytm-pivot-bar-item-renderer a[href="/shorts"]',
 comments:'ytd-watch-flexy #comments,ytm-watch ytm-comments-entry-point-header-renderer',
 end:'#movie_player .ytp-ce-element,#movie_player .ytp-endscreen-content',
 previews:'ytd-video-preview,#inline-preview-player,ytm-inline-preview-renderer'
};
function setFocusStyle(){
 if(prefs.enabled&&Object.keys(selectors).some(k=>prefs[k])){
  focusSheet.textContent=Object.keys(selectors).filter(k=>prefs[k]).map(k=>selectors[k]+'{display:none!important}').join('\n');
  if(!focusSheet.isConnected)(document.head||document.documentElement).append(focusSheet);
 }else focusSheet.remove();
}
function safeWatch(){const r=route(location.href);if(r.kind!=='watch'||r.id!==active.id)return null;
 const roots=[...document.querySelectorAll('ytd-watch-flexy[video-id],ytm-watch[video-id]')].filter(e=>e.getAttribute('video-id')===r.id&&e.isConnected);
 return roots.length===1?roots[0]:null;
}
function visible(el){try{return el.isConnected&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none'}catch{return false}}
function media(){let watch=safeWatch();if(!watch)return null;let players=[...watch.querySelectorAll('#movie_player')].filter(visible);if(players.length!==1)return null;let player=players[0];if(player.classList.contains('ad-showing')||player.classList.contains('ad-interrupting'))return null;
 return pickCandidate([...player.querySelectorAll('video')].map(v=>({v,visible:visible(v),ready:v.readyState>=1,ad:v.classList.contains('video-thumbnail')})))?.v||null;}
function contentRoot(){const watch=safeWatch();return watch?(watch.querySelector('#player')||watch.querySelector('#movie_player')):null;}
function anchor(){const el=contentRoot();if(el&&el.parentNode){if(el.nextElementSibling!==host)el.insertAdjacentElement('afterend',host);host.style.position='static';host.style.bottom='';host.style.left='';host.style.right='';anchorId=active.id;return;}
 if(!el){const taker=document.querySelector('ytd-masthead,ytm-mobile-topbar-renderer')||null;if(taker&&taker.parentNode&&taker.nextElementSibling!==host){taker.insertAdjacentElement('afterend',host);host.style.position='static';host.style.bottom='';host.style.left='';host.style.right='';}else if(!host.isConnected){host.style.cssText+=';position:fixed;bottom:12px;left:12px;right:12px;z-index:9999;max-width:640px;';document.body.append(host);}}
}
function bindMedia(){let next=open==='speed'?media():null;if(next===boundMedia)return;if(boundMedia)boundMedia.removeEventListener('ratechange',updateRate);boundMedia=next;if(next)next.addEventListener('ratechange',updateRate);updateRate();}
function updateRate(){const b=shadow.querySelector('[aria-label="Playback speed"]');if(b){b.textContent=boundMedia?String(boundMedia.playbackRate)+'×':'Speed';b.disabled=active.kind!=='watch';}for(const k of ['Back 10 seconds','Forward 10 seconds']){const x=shadow.querySelector('[aria-label="'+k+'"]');if(x)x.disabled=active.kind!=='watch'}}
function el(tag,text,cls){const x=document.createElement(tag);if(text!==undefined)x.textContent=String(text);if(cls)x.className=cls;return x}
function btn(label,action,aria=label,pressed){const b=el('button',label);b.type='button';b.setAttribute('aria-label',aria);if(typeof pressed==='boolean')b.setAttribute('aria-pressed',String(pressed));b.addEventListener('click',e=>{if(e?.isTrusted===true)action(e)});return b}
function status(s){message=s;const e=shadow.querySelector('[role=status]');if(e)e.textContent=message;}
function setPrefs(next){prefs=settings(next);const stored=storeSet('lecternlight.settings.v1',prefs);setFocusStyle();message=stored?'Settings saved for this browser.':'Session only: userscript storage unavailable.';render();}
function show(panel){const next=open===panel?'':panel;if(open==='study'&&next!=='study'&&working){generation++;working=false;cancelPending();message='Transcript check cancelled; no new text copied.'}open=next;bindMedia();render();const b=shadow.querySelector('[data-panel="'+panel+'"]');if(!open)b?.focus();else shadow.querySelector('.panel h2')?.focus()}
function groupButton(label,panel,aria=label){const b=btn(label,()=>show(panel),aria);b.dataset.panel=panel;b.setAttribute('aria-expanded',String(open===panel));return b}
function seekBy(delta){const v=media();if(!v){status('Wait for the current native video; no playback changed.');return;}try{let ranges=[];for(let i=0;i<v.seekable.length;i++)ranges.push([v.seekable.start(i),v.seekable.end(i)]);const t=seekTarget(v.currentTime,delta,v.duration,ranges);if(t===null){status('Seek range unavailable.');return;}v.currentTime=t;status('Seek requested to '+time(t)+'.');}catch{status('Native player rejected seek.');}}
function setRate(r){const v=media();if(!v)return status('Current native video unavailable.');try{v.playbackRate=r;status('Native rate: '+v.playbackRate+'×');updateRate();}catch{status('Native player rejected rate.');}}
function time(t){let s=Math.max(0,Math.floor(t)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),ss=String(s%60).padStart(2,'0');return h?h+':'+String(m).padStart(2,'0')+':'+ss:m+':'+ss}
function focusPanel(panel){let h=el('h2','Focus');panel.append(h,el('p','Visual hiding only. It does not prevent resource downloads or change your account.','hint'));
 const labels=el('div',undefined,'labels');for(const [key,name] of Object.entries({home:'Home recommendations',related:'Related videos',shorts:'Shorts shelves and nav link',comments:'Comments',end:'End cards',previews:'Hover previews'})){
  let l=el('label');let cb=document.createElement('input');cb.type='checkbox';cb.checked=prefs[key];cb.addEventListener('change',()=>setPrefs({...prefs,[key]:cb.checked}));l.append(cb,document.createTextNode(name));labels.append(l);}
 panel.append(labels);
}
function speedPanel(panel){panel.append(el('h2','Playback rate'));let row=el('div',undefined,'row');for(let r of [.5,.75,1,1.25,1.5,1.75,2,2.5,3,4]){let b=btn(r+'x',()=>{setRate(r);open='';bindMedia();render();shadow.querySelector('[aria-label="Playback speed"]')?.focus();});b.disabled=!boundMedia;row.append(b)}panel.append(row,el('p','Changes native playback only. Site restrictions and rate resets may apply; the dock reports observed rate.','hint'))}
function panelElement(watch){
 if(!watch)return null;const all=[...watch.querySelectorAll('ytd-engagement-panel-section-list-renderer,ytm-engagement-panel')].filter(p=>p.isConnected&&visible(p)&&p.getAttribute('visibility')!=='ENGAGEMENT_PANEL_VISIBILITY_HIDDEN'&&p.getAttribute('visibility')!=='ENGAGEMENT_PANEL_VISIBILITY_COLLAPSED'&&(/transcript/i.test(p.getAttribute('target-id')||'')||p.querySelector('ytd-transcript-segment-renderer,transcript-segment-view-model')));
 return all.length===1?all[0]:null;
}
function panelData(watch){const p=panelElement(watch);if(!p)return null;if(blockedPanel&&p!==blockedPanel)blockedPanel=null;if(p===blockedPanel)return null;lastPanel=p;const nodes=p.querySelectorAll('ytd-transcript-segment-renderer,transcript-segment-view-model');if(nodes.length>MAX_CAPTURE_SEGMENTS)throw Error('Visible transcript exceeds the local capture limit; nothing copied.');let chars=0;const rows=[...nodes].map(e=>{
  const t=e.querySelector('.segment-timestamp,.ytwTranscriptSegmentViewModelTimestamp');
  const content=e.querySelector('.segment-text,.ytAttributedStringHost,[role="text"]');
  const text=content?.textContent?.trim()||'';chars+=text.length;if(chars>MAX_TRANSCRIPT_TEXT)throw Error('Visible transcript exceeds the local text limit; nothing copied.');return{stamp:t?.textContent?.trim()||'',text};
 });
 if(p.querySelector('tp-yt-paper-spinner[active], [aria-busy="true"]'))return null;
 const segments=validSegments(rows);return segments?{p,segments,key:JSON.stringify(segments)}:null;
}
let waiting=null;
function delay(ms){return new Promise(res=>{const id=setTimeout(()=>{if(waiting?.id===id)waiting=null;res()},ms);waiting={id,resolve:res}})}
function cancelPending(){if(waiting){const q=waiting;waiting=null;clearTimeout(q.id);q.resolve()}}
async function readTranscript(){
 const watch=safeWatch(),id=active.id,token=generation;if(!watch||!id){status('No confirmed native watch page. Open the intended video first.');return;}
 if(working){status('Transcript check already underway.');return;}
 const existingPanel=panelElement(watch);if(needsPanelReopen&&existingPanel){status('Video changed. Close YouTube’s native transcript, then press Read while it is closed to confirm a fresh panel. Nothing copied.');return;}
 working=true;record=null;recordOwner=null;query='';segmentOffset=0;render();status('Checking native transcript panel…');
 try{
  // Only use the panel the user explicitly opened or click the one visible native text-labelled control.
  if(!existingPanel){let buttons=[...watch.querySelectorAll('button,[role="button"]')].filter(x=>visible(x)&&/^show transcript$/i.test((x.getAttribute('aria-label')||x.textContent||'').trim()));if(needsPanelReopen&&buttons.length!==1){message='Cannot confirm a unique native Show transcript control after navigation. Nothing copied.';return;}if(buttons.length===1){if(needsPanelReopen)blockedPanel=null;buttons[0].click();}}
  let prev='',stability=0,found=null;
  for(let i=0;i<40;i++){if(generation!==token||route(location.href).id!==id||safeWatch()!==watch)return;
   let x=panelData(watch);if(x&&staleTranscript&&staleTranscript.owner!==id&&(x.p===staleTranscript.panel||x.key===staleTranscript.key)){if(x.key===staleTranscript.key)x=null;}
   if(x){stability=x.key===prev?stability+1:1;prev=x.key;if(stability>=4){found=x;break}}else{prev='';stability=0}
   await delay(250);
  }
  if(generation!==token||safeWatch()!==watch)return;
  if(!found){message='No confirmed, stable visible transcript. Close and reopen YouTube’s native transcript then Retry. No partial copy.';return;}
  record={id,title:(watch.querySelector('h1')?.textContent||document.title||'').trim(),channel:(watch.querySelector('#channel-name')?.textContent||'Unknown').trim(),language:'Unknown (native UI)',segments:found.segments};
  recordOwner=found.p;needsPanelReopen=false;staleTranscript={owner:id,panel:found.p,key:found.key};
  message='Read '+found.segments.length+' visible segments through '+found.segments.at(-1).stamp+'. Whole-track completeness is not independently verified.';
 }catch(e){if(generation===token)message=e?.message||'Native transcript check failed; nothing copied.';}finally{if(generation===token){working=false;if(open==='study')render();else status(message);}}
}
async function copy(text,expectedId){if(active.id!==expectedId||route(location.href).id!==expectedId)return status('Video changed; nothing copied.');
 try{if(typeof GM_setClipboard==='function')GM_setClipboard(text,'text');else if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else throw Error('clipboard');status('Copied source-linked text.');}catch{status('Clipboard unavailable. No copy performed.');}}
function rowsForRecord(root){root.replaceChildren();if(!record||record.id!==active.id)return;const words=query.trim().toLowerCase(),matched=record.segments.filter(item=>!words||item.text.toLowerCase().includes(words));segmentOffset=Math.max(0,Math.min(segmentOffset,Math.max(0,matched.length-1)));const end=Math.min(matched.length,segmentOffset+MAX_VISIBLE_SEGMENTS);root.append(el('p',matched.length?(segmentOffset+1)+'–'+end+' of '+matched.length+' visible segments':'No matches','hint'));
 for(const item of matched.slice(segmentOffset,end)){let b=btn(item.stamp+' · '+item.text,()=>{const v=media();if(!v)return status('Current video unavailable.');seekBy(item.seconds-v.currentTime);},'Seek to '+item.stamp+' '+item.text);root.append(b)}
 if(segmentOffset>0)root.append(btn('Previous rows',()=>{segmentOffset=Math.max(0,segmentOffset-MAX_VISIBLE_SEGMENTS);rowsForRecord(root)}));if(end<matched.length)root.append(btn('Next rows',()=>{segmentOffset=end;rowsForRecord(root)}));
}
function studyPanel(panel){ensureNotes();panel.append(el('h2','Study · local and manual'));const native=el('p','Transcript uses the visible native caption panel. It is not an AI summary; missing or changed panels fail safely. Notes remain in this userscript’s local storage.','hint');panel.append(native);
 const row=el('div',undefined,'row');const read=btn(working?'Checking…':'Read visible transcript',readTranscript,'Read visible transcript');read.disabled=working||!safeWatch();row.append(read);
 if(record?.id===active.id){const box=document.createElement('input');box.type='checkbox';box.checked=timestamps;box.addEventListener('change',()=>{timestamps=box.checked});let lab=el('label');lab.append(box,document.createTextNode('Timestamps'));row.append(lab,btn('Copy transcript',()=>copy(transcriptText(record,timestamps),record.id)));}
 panel.append(row);
 if(record?.id===active.id){let input=document.createElement('input');input.type='search';input.placeholder='Find words in transcript';input.setAttribute('aria-label','Search transcript');input.value=query;let rows=el('div',undefined,'segments');input.addEventListener('input',()=>{query=input.value;segmentOffset=0;rowsForRecord(rows)});panel.append(input,rows);rowsForRecord(rows);}
 const ta=document.createElement('textarea');ta.rows=3;ta.maxLength=12000;ta.value=draft;ta.placeholder='What did you notice?';ta.setAttribute('aria-label','Private note draft');ta.addEventListener('input',()=>{draft=ta.value});panel.append(ta);
 let noteRow=el('div',undefined,'row');let save=btn('Save note at current time',()=>{let v=media();if(!v)return status('No confirmed playback time. Note draft retained.');let n=makeNote(active.id,v.currentTime,draft,crypto.randomUUID?.()||String(Date.now())+'-'+Math.random());if(!n)return status('Write a nonempty note first.');if(notes.length>=500)return status('Local note limit reached; export notes before adding more.');if(haveStore&&!notesWriteSafe)return status('Saved note storage could not be verified; no existing records overwritten. Draft retained.');const next=[...notes,n];if(haveStore){try{GM_setValue('lecternlight.notes.v1',next);const saved=GM_getValue('lecternlight.notes.v1',null);if(JSON.stringify(saved)!==JSON.stringify(next))throw Error('Unverified storage');}catch{notesWriteSafe=false;return status('Note write could not be verified. Draft retained; reload before retrying.')}}notes=next;draft='';message=haveStore?'Local note saved and verified.':'Session note only; export to retain it.';render();});save.disabled=!safeWatch();noteRow.append(save);
 let here=notes.filter(n=>n.videoId===active.id);let exp=btn('Export notes',()=>copy('Source: https://www.youtube.com/watch?v='+active.id+'\n'+here.map(n=>time(n.seconds)+' '+n.text).join('\n'),active.id));exp.disabled=!here.length;noteRow.append(exp);panel.append(noteRow);
 for(let n of here){let row=el('div',undefined,'note');row.append(btn(time(n.seconds),()=>{let v=media();if(v)seekBy(n.seconds-v.currentTime);},'Seek note '+time(n.seconds)),el('p',n.text));panel.append(row);}
 if(!haveStore)panel.append(el('p','Local persistence unavailable: notes are session-only.','hint'));else if(!notesWriteSafe)panel.append(el('p','Stored notes could not be verified. Existing records left untouched.','hint'));
}
function morePanel(panel){panel.append(el('h2','More'));const cb=document.createElement('input');cb.type='checkbox';cb.checked=prefs.keyboard;cb.addEventListener('change',()=>setPrefs({...prefs,keyboard:cb.checked}));let l=el('label');l.append(cb,document.createTextNode('Alt+Left / Alt+Right seek (only when player controls are focused)'));panel.append(l);
 panel.append(btn('Reset Focus and shortcuts',()=>{setPrefs({...prefs,enabled:false,keyboard:false});open='';render();}),el('p','Restore removes Lecternlight’s focus CSS and disables its keyboard shortcuts; the native player retains any explicitly chosen speed. To remove the dock, disable this userscript. No ad blocking, codec change, true audio-only, network prevention or download feature is installed.','hint'));
}
function render(){
 let bar=el('div',undefined,'bar');bar.append(el('span','Lecternlight','brand'),btn(prefs.enabled?'Focus ON':'Focus OFF',()=>setPrefs({...prefs,enabled:!prefs.enabled}),prefs.enabled?'Disable Focus':'Enable Focus',prefs.enabled),groupButton('Focus options','focus'));
 if(active.kind==='watch'){let left=btn('−10',()=>seekBy(-10),'Back 10 seconds'),speed=groupButton(boundMedia?String(boundMedia.playbackRate)+'×':'Speed','speed','Playback speed'),right=btn('+10',()=>seekBy(10),'Forward 10 seconds');bar.append(left,speed,right,groupButton('Study','study'));}
 bar.append(groupButton('More','more'));if(prefs.enabled)bar.append(btn('Restore',()=>setPrefs({...prefs,enabled:false}),'Restore YouTube'));
 shell.replaceChildren(bar);
 if(open){const panel=el('section',undefined,'panel');const f={focus:focusPanel,speed:speedPanel,study:studyPanel,more:morePanel}[open];if(f){f(panel);const title=panel.querySelector('h2');if(title)title.tabIndex=-1;shell.append(panel)}}
 let statusLine=el('div',message||'Beta · native playback · local study · visual Focus only','status');statusLine.setAttribute('role','status');statusLine.setAttribute('aria-live','polite');shell.append(statusLine);
}
const drafts=new Map();
function onRoute(){
 if(disposed)return;const next=route(location.href);if(next.kind==='outside'){destroy();return;}
 const changed=next.id!==active.id||next.kind!==active.kind;
 if(!changed){if(!host.isConnected||(active.kind==='watch'&&anchorId!==active.id&&anchorTries<2)){anchorTries++;anchor()}return;}
 blockedPanel=lastPanel;
 if(record&&recordOwner)staleTranscript={owner:active.id,panel:recordOwner,key:JSON.stringify(record.segments)};
 if(active.id&&draft.trim())drafts.set(active.id,draft);
 generation++;cancelPending();active=next;needsPanelReopen=next.kind==='watch';draft=drafts.get(next.id)||'';record=null;recordOwner=null;query='';segmentOffset=0;working=false;open='';anchorId=null;anchorTries=0;
 message='Video changed. Old transcript discarded; saved notes kept with their source.';bindMedia();render();anchor();
}
function keyboard(e){if(e.key==='Escape'&&open&&shadow.activeElement){e.stopPropagation();if(open==='study'&&working){generation++;working=false;cancelPending()}open='';bindMedia();render();shadow.querySelector('button')?.focus();return;}
 if(!prefs.keyboard||e.isComposing||!e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;const path=e.composedPath();if(path.some(x=>x?.matches?.('input,textarea,select,[contenteditable=true]')))return;
 // Do not hijack browser Alt+Arrow navigation from ordinary page content.
 if(!path.includes(host))return; e.preventDefault();seekBy(e.key==='ArrowLeft'?-10:10);
}
function destroy(){if(disposed)return;disposed=true;generation++;cancelPending();document.removeEventListener('yt-navigate-finish',onRoute);window.removeEventListener('popstate',onRoute);window.removeEventListener('pagehide',pagehide);window.removeEventListener('pageshow',pageshow);shadow.removeEventListener('keydown',keyboard);boundMedia?.removeEventListener('ratechange',updateRate);focusSheet.remove();host.remove();}
function pagehide(e){if(e.persisted){generation++;cancelPending();working=false;boundMedia?.removeEventListener('ratechange',updateRate);boundMedia=null}else destroy()}
function pageshow(e){if(e.persisted&&!disposed){onRoute();if(open)render()}}
render();anchor();setFocusStyle();
document.addEventListener('yt-navigate-finish',onRoute);window.addEventListener('popstate',onRoute);shadow.addEventListener('keydown',keyboard);
window.addEventListener('pagehide',pagehide);window.addEventListener('pageshow',pageshow);
})();

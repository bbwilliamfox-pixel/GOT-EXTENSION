// ==UserScript==
// @name         Crystal Chat Recovery (temporary)
// @namespace    crystal.recovery.local
// @version      0.2.0-beta.6
// @description  Recover visible source and messages; optional local webpage extraction.
// @match        https://example.com/*
// @match        https://developer.mozilla.org/*
// @match        https://en.wikipedia.org/*
// @match        https://www.w3.org/*
// @match        https://chatgpt.com/*
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==
(() => {
'use strict';
const LIMIT=48*1024*1024, enc=new TextEncoder();
function safeName(s){
  return (String(s).split(/[\\/]/).pop()||'').normalize('NFC').replace(/[<>:"|?*\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'_').replace(/^\.+|[ .]+$/g,'').slice(0,120)||'untitled';
}
function selectedName(s){
  const n=safeName(s);
  return /\.(html?|svg|js|mjs|cjs|jsx|tsx?|css|json|md|txt|dil|xml|py|zip|webp|png|jpe?g|gif|woff2?)$/i.test(n)?(/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])\./i.test(n)?'file-'+n:n):'';
}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function collect(doc){
  const turnSelector='[data-testid^="conversation-turn-"], article[data-turn]';
  const roleSelector='[data-message-author-role]';
  const hiddenSelector='[hidden],[aria-hidden="true"],[inert],[contenteditable="true"]';
  const allowed=new Set(['assistant','user']), turns=[], blocks=[], links=[], explicit=new Map();
  const visible=(el)=>{
    if(el.closest(hiddenSelector))return false;
    const css=doc.defaultView.getComputedStyle(el);
    if(css.visibility!=='visible')return false;
    if(el.getClientRects().length)return true;
    if(css.display!=='contents')return false;
    if(typeof doc.createRange!=='function')return false;
    const range=doc.createRange();
    range.selectNodeContents(el);
    return range.getClientRects().length>0;
  };
  // Observed on ChatGPT's anonymous web-mobile conversation (Dec. 21, 2026).
  // Do not use entire list items as message content: they also contain action controls.
  const mobileSelector='ol[data-conversation-transcript] > li[data-message-role]';
  const mobileRows=Array.from(doc.querySelectorAll(mobileSelector)).filter(visible);
  if(mobileRows.length){
    let frames=0;
    for(const row of mobileRows){
      const role=row.getAttribute('data-message-role');
      if(!allowed.has(role))continue;
      const selector=role==='assistant'?'[data-assistant-markdown-root]':'[data-user-message-copy]';
      let bodies=Array.from(row.querySelectorAll(selector)).filter(el=>visible(el)&&el.closest('li[data-message-role]')===row);
      bodies=bodies.filter(el=>!bodies.some(other=>other!==el&&other.contains(el)));
      if(!bodies.length)continue;
      const id=turns.length+1;
      turns.push({id,role,text:bodies.map(el=>el.innerText||'').join('\n\n')});
      if(role!=='assistant')continue;
      let n=0;
      for(const body of bodies){
        frames+=Array.from(body.querySelectorAll('iframe')).filter(visible).length;
        for(const a of body.querySelectorAll('a[download]'))if(visible(a))links.push({id,label:(a.innerText.trim()||a.getAttribute('download')||'Unnamed attachment').slice(0,120)});
        for(const pre of body.querySelectorAll('pre')){
          if(!visible(pre))continue;
          const el=pre.querySelector('code')||pre;
          if(!visible(el))continue;
          const text=el.textContent;if(!text||!text.trim())continue;
          const lang=String(el.getAttribute('data-code-language')||el.getAttribute('data-language')||pre.getAttribute('data-language')||(String(el.className).match(/(?:^|\s)language-([a-z0-9+#-]+)/i)||[])[1]||'').toLowerCase();
          const extensions={html:'html',svg:'svg',xml:'xml',js:'js',javascript:'js',css:'css',json:'json',typescript:'ts',ts:'ts',jsx:'jsx',tsx:'tsx',python:'py',markdown:'md'};
          const ext=Object.hasOwn(extensions,lang)?extensions[lang]:'txt';
          blocks.push({id,path:'visible-code/turn-'+id+'-block-'+(++n)+'.'+ext,text});
        }
      }
    }
    if(turns.length)return {turns,blocks,frames,links};
  }
  const candidates=Array.from(doc.querySelectorAll(roleSelector+','+turnSelector));
  for(const node of candidates){
    const role=node.getAttribute('data-message-author-role');
    if(!allowed.has(role)||!visible(node))continue;
    const wrapper=node.closest(turnSelector);
    if(!wrapper)continue;
    if(!explicit.has(wrapper))explicit.set(wrapper,[]);
    explicit.get(wrapper).push(node);
  }
  let frames=0;
  for(const node of candidates){
    const ownRole=node.getAttribute('data-message-author-role'), wrapper=node.closest(turnSelector);
    let role=ownRole, bodies=[node];
    if(role===null){
      if(!wrapper||wrapper!==node||explicit.has(node)||!visible(node))continue;
      role=node.getAttribute('data-turn');
      if(!allowed.has(role))continue;
      const selector=role==='assistant'?'.markdown, [data-message-content]':'[data-message-content], .whitespace-pre-wrap';
      bodies=Array.from(node.querySelectorAll(selector)).filter(el=>visible(el)&&el.closest(turnSelector)===node);
      bodies=bodies.filter(el=>!bodies.some(other=>other!==el&&other.contains(el)));
      if(!bodies.length)continue;
    }else{
      if(!allowed.has(role)||!visible(node))continue;
      if(explicit.get(wrapper)?.some(el=>el!==node&&el.contains(node)))continue;
    }
    const id=turns.length+1;
    turns.push({id,role,text:bodies.map(el=>el.innerText||'').join('\n\n')});
    if(role!=='assistant')continue;
    let n=0;
    for(const body of bodies){
      frames+=Array.from(body.querySelectorAll('iframe')).filter(visible).length;
      for(const a of body.querySelectorAll('a[download]'))if(visible(a))links.push({id,label:(a.innerText.trim()||a.getAttribute('download')||'Unnamed attachment').slice(0,120)});
      for(const pre of body.querySelectorAll('pre')){
        if(!visible(pre))continue;
        const code=pre.querySelector('code'), el=code||pre;
        if(!visible(el))continue;
        const text=el.textContent;
        if(!text||!text.trim())continue;
        const lang=String((String(el.className).match(/(?:^|\s)language-([a-z0-9+#-]+)/i)||[])[1]||el.getAttribute('data-language')||pre.getAttribute('data-language')||'').toLowerCase();
        const extensions={html:'html',svg:'svg',xml:'xml',js:'js',javascript:'js',css:'css',json:'json',typescript:'ts',ts:'ts',jsx:'jsx',tsx:'tsx',python:'py',markdown:'md'};
        const ext=Object.hasOwn(extensions,lang)?extensions[lang]:'txt';
        blocks.push({id,path:'visible-code/turn-'+id+'-block-'+(++n)+'.'+ext,text});
      }
    }
  }
  return {turns,blocks,frames,links};
}
function render(title,turns){
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; base-uri &apos;none&apos;; object-src &apos;none&apos;"><title>'+escape(title)+'</title><style>body{max-width:75ch;padding:1.3rem;margin:auto;background:#edf1ef;color:#162f2e;font:1rem/1.55 system-ui}article{background:#fff;border-radius:.65rem;padding:1rem;margin:1rem 0}pre{white-space:pre-wrap;overflow-wrap:anywhere}h2{font-size:1rem}</style><main><h1>'+escape(title)+'</h1><p>Loaded messages in the selected branch only. This is a transcript, not a copy of its interactive presentations.</p>'+turns.map(t=>'<article><h2>'+t.id+' · '+escape(t.role)+'</h2><pre>'+escape(t.text)+'</pre></article>').join('')+'</main></html>';
}
function crc32(arr){let c=0xffffffff;for(const x of arr){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function header(n){const b=new Uint8Array(n),v=new DataView(b.buffer);return {b,s:(i,x)=>v.setUint16(i,x,true),l:(i,x)=>v.setUint32(i,x,true)};}
function zip(entries){
  if(entries.length>4096)throw Error('Too many files. Try a smaller set.');
  const local=[],central=[],seen=new Set();
  let at=0,size=0;
  for(const [path,value] of entries){
    if(typeof path!=='string'||path.startsWith('/')||/[\\\x00-\x1f]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Unsafe file name.');
    const folded=path.toLowerCase();if(seen.has(folded))throw Error('Duplicate file name.');seen.add(folded);
    const name=enc.encode(path), a=typeof value==='string'?enc.encode(value):value;
    if(a.byteLength+at>LIMIT)throw Error('Backup exceeds 48 MiB. Remove some selected files and retry.');
    const crc=crc32(a),h=header(30),q=header(46);
    h.l(0,0x04034b50);h.s(4,20);h.s(6,0x800);h.s(12,33);h.l(14,crc);h.l(18,a.length);h.l(22,a.length);h.s(26,name.length);
    q.l(0,0x02014b50);q.s(4,20);q.s(6,20);q.s(8,0x800);q.s(14,33);q.l(16,crc);q.l(20,a.length);q.l(24,a.length);q.s(28,name.length);q.l(42,at);
    local.push(h.b,name,a);central.push(q.b,name);
    at+=30+name.length+a.length;size+=46+name.length;
  }
  if(at+size+22>LIMIT)throw Error('Backup exceeds 48 MiB.');
  const z=header(22);z.l(0,0x06054b50);z.s(8,entries.length);z.s(10,entries.length);z.l(12,size);z.l(16,at);
  return new Blob([...local,...central,z.b],{type:'application/zip'});
}
function inspect(doc){
 const diagnostics={roleNodes:null,turnWrappers:null,mobileRows:null,preNodes:null,scanFailed:false};
 try{
   diagnostics.roleNodes=doc.querySelectorAll('[data-message-author-role]').length;
   diagnostics.turnWrappers=doc.querySelectorAll('[data-testid^="conversation-turn-"], article[data-turn]').length;
   diagnostics.mobileRows=doc.querySelectorAll('ol[data-conversation-transcript] > li[data-message-role]').length;
   diagnostics.preNodes=doc.querySelectorAll('main pre').length;
   return {...collect(doc),diagnostics};
 }catch(_){return {turns:[],blocks:[],frames:0,links:[],diagnostics:{...diagnostics,scanFailed:true}};}
}
async function buildPackage(snapshot,files,manual,sourceOnly,title){
 const entries=[],meta=[],originals=[],skipped=[];let payloadSize=0;
 const add=(path,value,kind)=>{
   const bytes=typeof value==='string'?enc.encode(value):value;
   payloadSize+=bytes.byteLength;
   if(payloadSize>LIMIT||entries.length>=4094)throw Error('Backup exceeds size or file count limit. Use a smaller set.');
   entries.push([path,value]);meta.push({path,kind,bytes:bytes.byteLength,data:bytes});
 };
 const manualCode=String(manual.code||''),manualMessage=String(manual.message||'');
 if(!sourceOnly&&snapshot.turns.length)add('chat.html',render(title,snapshot.turns),'rendered-transcript');
 for(const id of new Set(snapshot.blocks.map(b=>b.id))){
   const associated=snapshot.turns.find(t=>t.id===id);
   if(associated)add('visible-messages/turn-'+id+'.txt',associated.text,'rendered-associated-message');
 }
 for(const b of snapshot.blocks)add(b.path,b.text,'rendered-code-candidate');
 if(manualCode.length)add('manual/source.txt',manualCode,'user-pasted-text');
 if(manualMessage.length&&(!sourceOnly||manualCode.length))add('manual/associated-message.txt',manualMessage,'user-pasted-context');
 if(files.reduce((x,f)=>x+f.size,0)+payloadSize>LIMIT)throw Error('Selected files exceed remaining backup size.');
 for(let i=0;i<files.length;i++){
   const f=files[i],n=selectedName(f.name);
   if(!n){skipped.push(safeName(f.name));continue;}
   const out='picked-originals/'+String(i+1).padStart(3,'0')+'/'+n;
   add(out,new Uint8Array(await f.arrayBuffer()),'user-picked-file-bytes');originals.push(out);
 }
 if(sourceOnly&&!snapshot.blocks.length&&!originals.length&&!manualCode.length)throw Error('No visible code or supported local files. Paste copied source or add an original file.');
 if(!sourceOnly&&!snapshot.turns.length&&!originals.length&&!manualCode.length&&!manualMessage.length)throw Error('No rendered chat messages detected. Try pasted text or a downloaded file.');
 const coverage={loadedTurns:snapshot.turns.length,visibleCodeCandidates:snapshot.blocks.length,uninspectedFrames:snapshot.frames,manualCode:!!manualCode.length,manualContext:!!manualMessage.length,chosenFiles:originals.length,completeness:'unknown',diagnostics:snapshot.diagnostics??null,mode:sourceOnly?'source-only':'backup'};
 add('backup-status.txt',['Coverage: loaded visible branch only; completeness unknown.','Loaded turns: '+coverage.loadedTurns,'Visible code candidates: '+coverage.visibleCodeCandidates,'Manually pasted source: '+coverage.manualCode+' (text, not verified original bytes)','User-selected file bytes: '+coverage.chosenFiles,'Uninspected frames: '+coverage.uninspectedFrames,'Unsupported selected files skipped: '+(skipped.join(', ')||'none'),snapshot.turns.length?'Transcript included only in full backup.':'No automatic transcript was captured.','Hashes establish integrity of captured bytes, not completeness or authenticity. Inspect files as text before running.'].join('\n')+'\n','coverage-report');
 const hasher=globalThis.crypto?.subtle;
 const filesManifest=[];
 for(const {path,kind,bytes,data} of meta){
   const hash=hasher?Array.from(new Uint8Array(await hasher.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join(''):null;
   filesManifest.push({path,kind,bytes,sha256:hash});
 }
 entries.push(['manifest.json',JSON.stringify({schema:1,build:'0.2.0-beta.6',integrity:hasher?'SHA-256 of packaged payloads':'unavailable on this browser',coverage,entries:filesManifest},null,2)+'\n']);
 return {entries,coverage};
}
if(typeof document==='undefined'){if(typeof module==='object')module.exports={zip,render,collect,inspect,buildPackage,safeName,selectedName};return;}
if(location.hostname!=='chatgpt.com'||window.top!==window||document.getElementById('crystal-chat-recovery-local'))return;
const host=document.createElement('div');host.id='crystal-chat-recovery-local';document.body.append(host);
const s=host.attachShadow({mode:'open'});
s.innerHTML='<style>:host{all:initial;position:fixed;bottom:5rem;right:1rem;z-index:2147483645;color:#e8f1ef;font:15px/1.4 system-ui}button{background:#173d3a;color:#f5faf8;padding:.65rem .8rem;border:1px solid #88b9b0;border-radius:.65rem;font:inherit;cursor:pointer;min-height:44px}button:focus-visible,input:focus-visible{outline:2px solid #fff;outline-offset:3px}section{width:min(19rem,calc(100vw - 3rem));background:#162b29;padding:.9rem;border:1px solid #88b9b0;border-radius:.7rem;box-shadow:0 10px 40px #0005;margin-bottom:.35rem}input{max-width:100%;margin:.4rem 0}textarea{width:100%;box-sizing:border-box;min-height:3.5rem;resize:vertical;background:#102321;color:inherit;border:1px solid #88b9b0;padding:.4rem;font:inherit}p{margin:.5rem 0}label{display:block}section{max-height:65vh;overflow:auto}#inventory p{overflow-wrap:anywhere}#inventory pre{white-space:pre-wrap;max-height:12rem;overflow:auto}</style><section id="panel" hidden aria-label="Crystal Chat Recovery"><strong>Back up this chat</strong><p>Test build 0.2.0-beta.6. Scroll up until the earliest turn you need is loaded. Code blocks are copies from the page, not verified full files.</p><label for="files">Add original files you already downloaded (optional)</label><input id="files" type="file" multiple accept=".html,.htm,.svg,.js,.mjs,.cjs,.jsx,.ts,.tsx,.css,.json,.md,.txt,.png,.jpg,.jpeg,.webp,.gif,.woff,.woff2,.dil,.xml,.py,.zip"><div id="inventory" aria-label="Source inventory"></div><details><summary>Manual source if detection fails</summary><p>Use ChatGPT’s Copy button, then paste into the appropriate box. Pasted text is not verified original file bytes.</p><label for="manual-code">Source text</label><textarea id="manual-code" rows="3" spellcheck="false"></textarea><label for="manual-message">Associated message (optional)</label><textarea id="manual-message" rows="3"></textarea></details><button id="page-extraction" type="button">Extract webpage</button> <button id="refresh" type="button">Refresh preview</button> <button id="source" type="button">Download source bundle</button> <button id="save" type="button">Download backup</button><p id="status" role="status">Nothing uploaded. Your browser saves the bundle locally.</p></section><button id="open" type="button" aria-expanded="false" aria-controls="panel">Chat backup</button>';
const $=q=>s.querySelector(q);
const panel=$('#panel'),open=$('#open'),save=$('#save'),input=$('#files'),status=$('#status'),source=$('#source'),inventory=$('#inventory'),manualCode=$('#manual-code'),manualMessage=$('#manual-message');
function resetInputs(){input.value='';manualCode.value='';manualMessage.value='';status.textContent='Nothing uploaded. Your browser saves the bundle locally.';}
let route='';
function show(v){panel.hidden=!v;open.setAttribute('aria-expanded',String(v));if(v){if(route!==location.pathname){resetInputs();route=location.pathname;}preview();$('#refresh').focus();}else open.focus();}
open.onclick=()=>show(panel.hidden);
$('#page-extraction').onclick=()=>{const target=document.getElementById('crystal-page-probe');if(!target){status.textContent='Page mode not available on this browser.';return;}show(false);target.hidden=false;target.shadowRoot.querySelector('#open').click();};
s.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();show(false);}});
function preview(){
 const snapshot=inspect(document);
 inventory.replaceChildren();
 const line=t=>{const p=document.createElement('p');p.textContent=t;inventory.append(p);};
 const picked=Array.from(input.files||[]);
 line(snapshot.turns.length+' loaded messages · '+(snapshot.diagnostics.scanFailed?'scan failed':'scan complete'));
 line('Diagnostics: '+String(snapshot.diagnostics.roleNodes??'unknown')+' role nodes · '+String(snapshot.diagnostics.turnWrappers??'unknown')+' turn wrappers · '+String(snapshot.diagnostics.mobileRows??'unknown')+' mobile rows · '+String(snapshot.diagnostics.preNodes??'unknown')+' main code containers');
 line(snapshot.blocks.length+' visible code candidates · '+picked.length+' selected local files · '+snapshot.frames+' frames not inspected');
 for(const l of snapshot.links)line('Turn '+l.id+' · Browser attachment (download it normally, then add here): '+l.label);
 for(const b of snapshot.blocks){
  const details=document.createElement('details'), summary=document.createElement('summary'), pre=document.createElement('pre');
  summary.textContent=b.path;pre.textContent=b.text;details.append(summary,pre);
  const message=document.createElement('p');message.textContent=snapshot.turns.find(t=>t.id===b.id).text;
  details.append(message);inventory.append(details);
 }
 for(const f of picked)line('Selected local file: '+safeName(f.name)+' ('+f.size+' bytes)'+(selectedName(f.name)?'':' — unsupported, will skip'));
}
$('#refresh').onclick=preview;input.onchange=preview;
save.onclick=()=>download(false);source.onclick=()=>download(true);
async function download(sourceOnly){
 if(route!==location.pathname){resetInputs();route=location.pathname;status.textContent='You changed chats. Review this chat, reselect any files, then try again.';return;}
 const path=route;
 save.disabled=true;source.disabled=true;
 try{
  const snapshot=inspect(document);
  const {entries,coverage}=await buildPackage(snapshot,Array.from(input.files||[]),{code:manualCode.value,message:manualMessage.value},sourceOnly,document.title||'Chat backup');
  if(path!==location.pathname)throw Error('The chat changed while gathering files. No download started.');
  const url=URL.createObjectURL(zip(entries)),a=document.createElement('a');
  a.href=url;a.download=(sourceOnly?'crystal-source-bundle-':'crystal-chat-backup-')+new Date().toISOString().replace(/[:.]/g,'-')+'.zip';a.hidden=true;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  status.textContent='Download requested: '+coverage.loadedTurns+' turns, '+coverage.visibleCodeCandidates+' code candidates, '+coverage.chosenFiles+' chosen files'+(coverage.manualCode?', plus pasted source':'')+'. Check Downloads.';
 }catch(e){status.textContent=e?.message||'Could not create the backup.';}
 finally{save.disabled=false;source.disabled=false;}
}
})();

(() => {
'use strict';
const LIMIT=48*1024*1024, enc=new TextEncoder();
function extractPage(doc,wholeBody=false){
 const limit=2*1024*1024;
 const skip=new Set(['SCRIPT','STYLE','NOSCRIPT','TEMPLATE','IFRAME','FRAME','OBJECT','EMBED','FORM','INPUT','TEXTAREA','SELECT','OPTION','BUTTON','SVG','CANVAS','VIDEO','AUDIO','META','LINK']);
 const semantic=new Set(['BODY','MAIN','ARTICLE','SECTION','HEADER','FOOTER','NAV','ASIDE','DIV','P','H1','H2','H3','H4','H5','H6','UL','OL','LI','DL','DT','DD','TABLE','THEAD','TBODY','TR','TH','TD','BLOCKQUOTE','PRE','CODE','B','STRONG','I','EM','SPAN','A','FIGURE','FIGCAPTION','BR','HR','DETAILS','SUMMARY','MAIN']);
 const blocks=new Set(['BODY','MAIN','ARTICLE','SECTION','HEADER','FOOTER','NAV','ASIDE','DIV','P','H1','H2','H3','H4','H5','H6','LI','DT','DD','TR','BLOCKQUOTE','PRE','FIGURE','FIGCAPTION']);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const visible=n=>{
   if(!n||n.nodeType!==1||skip.has(n.tagName)||(n.getAttribute('id')==='crystal-page-probe'||n.getAttribute('id')==='crystal-chat-recovery-local')||n.hasAttribute('hidden')||n.hasAttribute('inert')||n.getAttribute('aria-hidden')==='true'||n.hasAttribute('contenteditable')&&n.getAttribute('contenteditable')!=='false')return false;
   const css=doc.defaultView.getComputedStyle(n);
   return css.visibility==='visible'&&css.opacity!=='0'&&css.display!=='none'&&(n.getClientRects().length>0||css.display==='contents');
 };
 const reachable=n=>{for(let e=n;e;e=e.parentElement)if(e.nodeType===1&&!visible(e))return false;return true;};
 let root=wholeBody?doc.body:Array.from(doc.querySelectorAll('main, [role="main"]')).find(reachable)||Array.from(doc.querySelectorAll('article')).find(reachable)||doc.body;
 const scope=root===doc.body?'body':root?.tagName.toLowerCase()||'unknown';
 const codes=[];let nodes=0,characters=0,skipped=0,uninspectedFrames=0,codeCount=0;
 function walk(n,depth,inPre){
   if(depth>120||++nodes>50000)throw Error('Page too large for this diagnostic. Try main content.');
   if(n.nodeType===3){const text=n.nodeValue||'';characters+=text.length;if(characters>limit)throw Error('Page text exceeds 2 Mi characters. Try a smaller page.');return {text,markup:esc(text)};}
   if(n.nodeType!==1)return {text:'',markup:''};
   if(!visible(n)){if(n.tagName==='IFRAME'||n.tagName==='FRAME')uninspectedFrames++;skipped++;return {text:'',markup:''};}
   const tag=n.tagName;
   if(tag==='BR')return {text:'\n',markup:'<br>'};
   if(tag==='HR')return {text:'\n',markup:'<hr>'};
   let text='',markup='';
   for(const child of n.childNodes){const result=walk(child,depth+1,inPre||tag==='PRE');text+=result.text;markup+=result.markup;}
   if((tag==='PRE'||tag==='CODE'&&!inPre)&&text.trim()){
     const codeEl=tag==='PRE'?Array.from(n.childNodes).find(c=>c.nodeType===1&&c.tagName==='CODE')||n:n;
     const lang=String(codeEl.getAttribute('data-code-language')||codeEl.getAttribute('data-language')||(String(codeEl.className||'').match(/(?:^|\s)language-([a-z0-9#+-]+)/i)||[])[1]||'').toLowerCase();
     codeCount++;if(codes.length<150)codes.push({kind:tag==='PRE'?'block':'inline',language:lang,text});
   }
   if(semantic.has(tag)){const name=tag.toLowerCase();markup='<'+name+'>'+markup+'</'+name+'>';}
   if(blocks.has(tag)&&!inPre)text+='\n';
   return {text,markup};
 }
 if(!root||!reachable(root))throw Error('No visible text available.');
 const item=walk(root,0,false),text=item.text.trim(),markup=item.markup;
 if(!text)throw Error('No visible text detected in this scope.');
 return {scope,text,markup,codes,codeCount,nodes,skipped,uninspectedFrames,codeLimitReached:codeCount>codes.length};
}
async function packPage(page,title,hostname){
 const entries=[['visible-text.txt',page.text],['rendered-markup.html.txt',page.markup]];
 const ext={javascript:'js',js:'js',typescript:'ts',ts:'ts',python:'py',html:'html',svg:'svg',css:'css',json:'json',xml:'xml',sh:'sh',bash:'sh'};
 for(const [i,c] of page.codes.entries())entries.push(['code/'+String(i+1).padStart(3,'0')+'.'+(Object.hasOwn(ext,c.language)?ext[c.language]:'txt'),c.text]);
 const receipt={schema:1,build:'0.2.0-beta.6',site:hostname,title,scope:page.scope,characters:page.text.length,visitedNodes:page.nodes,skippedBranches:page.skipped,uninspectedFrames:page.uninspectedFrames,detectedCode:page.codeCount,exportedCode:page.codes.length,codeLimitReached:page.codeLimitReached,coverage:'loaded rendered DOM only; original files and full website source not inferred',excluded:'forms, editable elements, hidden content, scripts, style, frame contents, media, attributes and link destinations',code:page.codes.map((c,i)=>({index:i+1,kind:c.kind,language:c.language,classification:'visible-rendered-text-candidate'}))};
 entries.push(['capture-report.json',JSON.stringify(receipt,null,2)+'\n']);
 const hasher=globalThis.crypto?.subtle,manifest=[];
 for(const [path,value] of entries){const b=enc.encode(value);manifest.push({path,bytes:b.byteLength,sha256:hasher?Array.from(new Uint8Array(await hasher.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join(''):null});}
 entries.push(['manifest.json',JSON.stringify({schema:1,integrity:hasher?'SHA-256 of captured bytes':'unavailable',entries:manifest},null,2)+'\n']);
 return entries;
}
function crc32(arr){let c=0xffffffff;for(const x of arr){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function header(n){const b=new Uint8Array(n),v=new DataView(b.buffer);return {b,s:(i,x)=>v.setUint16(i,x,true),l:(i,x)=>v.setUint32(i,x,true)};}
function zip(entries){
  if(entries.length>4096)throw Error('Too many files. Try a smaller set.');
  const local=[],central=[],seen=new Set();
  let at=0,size=0;
  for(const [path,value] of entries){
    if(typeof path!=='string'||path.startsWith('/')||/[\\\x00-\x1f]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('Unsafe file name.');
    const folded=path.toLowerCase();if(seen.has(folded))throw Error('Duplicate file name.');seen.add(folded);
    const name=enc.encode(path), a=typeof value==='string'?enc.encode(value):value;
    if(a.byteLength+at>LIMIT)throw Error('Backup exceeds 48 MiB. Remove some selected files and retry.');
    const crc=crc32(a),h=header(30),q=header(46);
    h.l(0,0x04034b50);h.s(4,20);h.s(6,0x800);h.s(12,33);h.l(14,crc);h.l(18,a.length);h.l(22,a.length);h.s(26,name.length);
    q.l(0,0x02014b50);q.s(4,20);q.s(6,20);q.s(8,0x800);q.s(14,33);q.l(16,crc);q.l(20,a.length);q.l(24,a.length);q.s(28,name.length);q.l(42,at);
    local.push(h.b,name,a);central.push(q.b,name);
    at+=30+name.length+a.length;size+=46+name.length;
  }
  if(at+size+22>LIMIT)throw Error('Backup exceeds 48 MiB.');
  const z=header(22);z.l(0,0x06054b50);z.s(8,entries.length);z.s(10,entries.length);z.l(12,size);z.l(16,at);
  return new Blob([...local,...central,z.b],{type:'application/zip'});
}
if(typeof document==='undefined'){if(typeof module==='object')module.exports={...module.exports,extractPage,packPage,zip};return;}
if(window.top!==window||document.getElementById('crystal-page-probe'))return;
const host=document.createElement('div');host.id='crystal-page-probe';const chatMode=location.hostname==='chatgpt.com';if(chatMode)host.hidden=true;document.body.append(host);
const shadow=host.attachShadow({mode:'open'});
shadow.innerHTML='<style>:host([hidden]){display:none}:host{position:fixed;right:1rem;bottom:5rem;z-index:2147483647;color:#e7f2eb;font:16px/1.4 system-ui}button{font:inherit;background:#153934;color:inherit;border:1px solid #8fbfb1;border-radius:.55rem;padding:.65rem .8rem;min-height:44px}section{width:min(20rem,calc(100vw - 2rem));background:#152824;border:1px solid #8fbfb1;border-radius:.6rem;padding:.85rem;margin-bottom:.4rem;max-height:70vh;overflow:auto}section[hidden]{display:none}p{margin:.45rem 0}label{display:block}button:focus-visible{outline:2px solid white}#result{overflow-wrap:anywhere}</style><section id="panel" hidden><strong>Crystal page extraction · beta.5</strong><p>Read-only test of the visible page, not complete original source. Nothing is sent anywhere.</p><label><input id="body" type="checkbox"> Include entire visible page</label><p id="result">Not scanned yet.</p><button id="scan">Scan page</button> <button id="download">Download ZIP</button><p id="status" role="status"></p></section><button id="open" aria-expanded="false">Page probe</button>';
const $=s=>shadow.querySelector(s),panel=$('#panel'),open=$('#open'),result=$('#result'),status=$('#status'),download=$('#download');
let last=null,route='';
function scan(){
 try{last=extractPage(document,$('#body').checked);route=location.href;
 result.textContent=last.scope+' · '+last.text.length+' text characters · '+last.codeCount+' code blocks/snippets · '+last.nodes+' nodes examined'+(last.codeLimitReached?' · first 150 code candidates exported':'');
 status.textContent='Scan complete. No data uploaded.';return true;}
 catch(e){last=null;result.textContent='No capture: '+(e.message||'scan failed');status.textContent='Nothing downloaded.';return false;}
}
open.onclick=()=>{panel.hidden=!panel.hidden;open.setAttribute('aria-expanded',String(!panel.hidden));if(chatMode&&panel.hidden){host.hidden=true;const b=document.getElementById('crystal-chat-recovery-local')?.shadowRoot?.querySelector('#open');b?.focus();}if(!panel.hidden){last=null;result.textContent='Not scanned yet. Press Scan page or Download ZIP.';status.textContent='';}};
$('#scan').onclick=scan;$('#body').onchange=()=>{last=null;result.textContent='Scope changed. Scan again.';};
download.onclick=async()=>{download.disabled=true;try{
 if(!scan())return;
 const current=route,entries=await packPage(last,document.title,location.hostname);
 if(location.href!==current)throw Error('Page changed. Scan again.');
 const url=URL.createObjectURL(zip(entries)),a=document.createElement('a');a.href=url;a.download='crystal-page-probe-'+location.hostname+'-'+Date.now()+'.zip';a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 status.textContent='Download requested. Check Downloads. ZIP includes visible text, markup, code and manifest.';
 }catch(e){status.textContent=e.message||'Download failed.';}finally{download.disabled=false;}};
})();

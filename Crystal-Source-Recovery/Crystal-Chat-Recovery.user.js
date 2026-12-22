// ==UserScript==
// @name         Crystal Chat Recovery (temporary)
// @namespace    crystal.recovery.local
// @version      0.2.0-beta.5
// @description  Local generic page extraction diagnostic. Explicit scan/download only.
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
function extractPage(doc,wholeBody=false){
 const limit=2*1024*1024;
 const skip=new Set(['SCRIPT','STYLE','NOSCRIPT','TEMPLATE','IFRAME','FRAME','OBJECT','EMBED','FORM','INPUT','TEXTAREA','SELECT','OPTION','BUTTON','SVG','CANVAS','VIDEO','AUDIO','META','LINK']);
 const semantic=new Set(['BODY','MAIN','ARTICLE','SECTION','HEADER','FOOTER','NAV','ASIDE','DIV','P','H1','H2','H3','H4','H5','H6','UL','OL','LI','DL','DT','DD','TABLE','THEAD','TBODY','TR','TH','TD','BLOCKQUOTE','PRE','CODE','B','STRONG','I','EM','SPAN','A','FIGURE','FIGCAPTION','BR','HR','DETAILS','SUMMARY','MAIN']);
 const blocks=new Set(['BODY','MAIN','ARTICLE','SECTION','HEADER','FOOTER','NAV','ASIDE','DIV','P','H1','H2','H3','H4','H5','H6','LI','DT','DD','TR','BLOCKQUOTE','PRE','FIGURE','FIGCAPTION']);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const visible=n=>{
   if(!n||n.nodeType!==1||skip.has(n.tagName)||n.getAttribute('id')==='crystal-page-probe'||n.hasAttribute('hidden')||n.hasAttribute('inert')||n.getAttribute('aria-hidden')==='true'||n.hasAttribute('contenteditable')&&n.getAttribute('contenteditable')!=='false')return false;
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
 const receipt={schema:1,build:'0.2.0-beta.5',site:hostname,title,scope:page.scope,characters:page.text.length,visitedNodes:page.nodes,skippedBranches:page.skipped,uninspectedFrames:page.uninspectedFrames,detectedCode:page.codeCount,exportedCode:page.codes.length,codeLimitReached:page.codeLimitReached,coverage:'loaded rendered DOM only; original files and full website source not inferred',excluded:'forms, editable elements, hidden content, scripts, style, frame contents, media, attributes and link destinations',code:page.codes.map((c,i)=>({index:i+1,kind:c.kind,language:c.language,classification:'visible-rendered-text-candidate'}))};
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
if(typeof document==='undefined'){if(typeof module==='object')module.exports={extractPage,packPage,zip};return;}
if(window.top!==window||document.getElementById('crystal-page-probe'))return;
const host=document.createElement('div');host.id='crystal-page-probe';document.body.append(host);
const shadow=host.attachShadow({mode:'open'});
shadow.innerHTML='<style>:host{position:fixed;right:1rem;bottom:5rem;z-index:2147483647;color:#e7f2eb;font:16px/1.4 system-ui}button{font:inherit;background:#153934;color:inherit;border:1px solid #8fbfb1;border-radius:.55rem;padding:.65rem .8rem;min-height:44px}section{width:min(20rem,calc(100vw - 2rem));background:#152824;border:1px solid #8fbfb1;border-radius:.6rem;padding:.85rem;margin-bottom:.4rem;max-height:70vh;overflow:auto}section[hidden]{display:none}p{margin:.45rem 0}label{display:block}button:focus-visible{outline:2px solid white}#result{overflow-wrap:anywhere}</style><section id="panel" hidden><strong>Crystal page extraction · beta.5</strong><p>Read-only test of the visible page, not complete original source. Nothing is sent anywhere.</p><label><input id="body" type="checkbox"> Include entire visible page</label><p id="result">Not scanned yet.</p><button id="scan">Scan page</button> <button id="download">Download ZIP</button><p id="status" role="status"></p></section><button id="open" aria-expanded="false">Page probe</button>';
const $=s=>shadow.querySelector(s),panel=$('#panel'),open=$('#open'),result=$('#result'),status=$('#status'),download=$('#download');
let last=null,route='';
function scan(){
 try{last=extractPage(document,$('#body').checked);route=location.href;
 result.textContent=last.scope+' · '+last.text.length+' text characters · '+last.codeCount+' code blocks/snippets · '+last.nodes+' nodes examined'+(last.codeLimitReached?' · first 150 code candidates exported':'');
 status.textContent='Scan complete. No data uploaded.';return true;}
 catch(e){last=null;result.textContent='No capture: '+(e.message||'scan failed');status.textContent='Nothing downloaded.';return false;}
}
open.onclick=()=>{panel.hidden=!panel.hidden;open.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){last=null;result.textContent='Not scanned yet. Press Scan page or Download ZIP.';status.textContent='';}};
$('#scan').onclick=scan;$('#body').onchange=()=>{last=null;result.textContent='Scope changed. Scan again.';};
download.onclick=async()=>{download.disabled=true;try{
 if(!scan())return;
 const current=route,entries=await packPage(last,document.title,location.hostname);
 if(location.href!==current)throw Error('Page changed. Scan again.');
 const url=URL.createObjectURL(zip(entries)),a=document.createElement('a');a.href=url;a.download='crystal-page-probe-'+location.hostname+'-'+Date.now()+'.zip';a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 status.textContent='Download requested. Check Downloads. ZIP includes visible text, markup, code and manifest.';
 }catch(e){status.textContent=e.message||'Download failed.';}finally{download.disabled=false;}};
})();

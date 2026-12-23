// ==UserScript==
// @name         Crystal Conversation Recovery (test)
// @namespace    crystal.recovery.structured
// @version      0.3.0-beta.1
// @description  Export the selected ChatGPT conversation or its original source candidates; local only.
// @match        https://chatgpt.com/*
// @grant        none
// @noframes
// @run-at       document-idle
// ==/UserScript==
(()=>{'use strict';
const VERSION='0.3.0-beta.1',LIMIT=48*1024*1024,enc=new TextEncoder();
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function routeId(path){const m=/^(?:\/g\/[^/]+)?\/c\/([^/]+)\/?$/.exec(path);return m&&UUID.test(m[1])?m[1]:null;}
function visible(m){return !!m&&['assistant','user'].includes(m.author?.role)&&(!m.channel||m.channel==='final')&&m.metadata?.is_visually_hidden_from_conversation!==true&&['text','multimodal_text','code'].includes(m.content?.content_type);}
const safe=s=>String(s??'').replace(/[^a-z0-9_-]/gi,'_').slice(0,90)||'unknown';
function pick(input,id,allowMissingId=false){if(!UUID.test(id))throw Error('Open a regular ChatGPT conversation.');const a=Array.isArray(input)?input:Array.isArray(input?.conversations)?input.conversations:[input?.conversation??input];const match=a.filter(x=>x&&[x.id,x.conversation_id].filter(Boolean).includes(id));if(match.length!==1){if(allowMissingId&&a.length===1&&a[0]&&!a[0].id&&!a[0].conversation_id&&a[0].mapping)return a[0];throw Error('The selected conversation ID was not found exactly once.');}return match[0];}
function fences(text){
 const lines=text.match(/[^\r\n]*(?:\r\n|\n|\r|$)/g)||[],out=[];let current=null;
 for(const line of lines){if(!line)continue;const naked=line.replace(/\r?\n$|\r$/,'');if(!current){const m=/^ {0,3}(`{3,}|~{3,})([^\r\n]*)$/.exec(naked);if(m)current={ch:m[1][0],length:m[1].length,language:m[2].trim().split(/\s+/)[0],text:''};continue;}
  const end=/^ {0,3}(`{3,}|~{3,})\s*$/.exec(naked);
  if(end&&end[1][0]===current.ch&&end[1].length>=current.length){out.push(current);current=null;}else current.text+=line;
 }
 return {blocks:out,unclosed:current?1:0};
}
const EXT={html:'html.txt',htm:'html.txt',svg:'svg.txt',js:'js',javascript:'js',typescript:'ts',ts:'ts',tsx:'tsx',jsx:'jsx',css:'css',json:'json',python:'py',py:'py',xml:'xml',sql:'sql',sh:'sh',bash:'sh',text:'txt',dil:'dil.txt'};
function collectConversation(input,id,allBranches=true,allowMissingId=false){
 const c=pick(input,id,allowMissingId), map=c.mapping;
 if(!map||typeof map!=='object'||Array.isArray(map)||Object.keys(map).length>50000)throw Error('Conversation mapping missing or too large.');
 const nodes=Object.entries(map),activeKeys=[],visited=new Set();let cur=c.current_node;
 if(typeof cur!=='string'||!map[cur])throw Error('Active branch was not found.');
 while(cur){if(visited.has(cur)||!map[cur])throw Error('Broken or cyclic active branch.');visited.add(cur);activeKeys.push(cur);cur=map[cur].parent??null;}
 activeKeys.reverse();const selected=allBranches?nodes:activeKeys.map(k=>[k,map[k]]);
 const allowedNodes=new Set(selected.filter(([_,n])=>visible(n?.message)).map(([k])=>k));
 const messages=[],sources=[];let objectsNotExported=0,unclosedFences=0,attachmentRefs=0,unmatchedAppBlocks=0;
 function add(mid,kind,text,index,ext){if(typeof text!=='string'||!text.trim())return;const base='source/'+safe(mid)+'-'+String(index).padStart(3,'0')+'-'+kind+'.'+ext;sources.push({messageId:mid,kind,path:base,text});}
 function parentOf(key){let p=map[key]?.parent,seen=new Set();while(p&&!allowedNodes.has(p)){if(seen.has(p)||!map[p])return null;seen.add(p);p=map[p].parent;}return p||null;}
 for(const [key,n] of selected){const m=n?.message;if(!visible(m))continue;const mid=String(m.id||key),parts=Array.isArray(m.content.parts)?m.content.parts:typeof m.content.text==='string'?[m.content.text]:[];
 const strings=parts.flatMap((p,i)=>typeof p==='string'?[{index:i,text:p}]:[]);objectsNotExported+=parts.length-strings.length;
 const refs=Array.isArray(m.metadata?.attachments)?m.metadata.attachments:[];attachmentRefs+=refs.length;
 const msg={nodeId:key,messageId:mid,parentNodeId:parentOf(key),role:m.author.role,createdAt:typeof m.create_time==='number'?m.create_time:null,contentType:m.content.content_type,parts:strings,hasNativeDIL:!!m.metadata?.model_dil_v2,attachmentCount:refs.length,unexportedNonTextParts:parts.length-strings.length};
 messages.push(msg);if(m.author.role!=='assistant')continue;let count=0;
 for(const p of strings){const t=p.text;
  if((msg.hasNativeDIL||/\{@body\b|\bDIL\.useState\s*\(/.test(t))&&/<(?:box|row|svg|text|title|caption|pressable|column|card|segmented-control)\b/i.test(t))add(mid,'dil-part',t,++count,'dil.txt');
  const f=fences(t);unclosedFences+=f.unclosed;
  for(const b of f.blocks){const ext=EXT[b.language.toLowerCase()]||'txt';add(mid,'fenced-code',b.text,++count,ext);}
  if(m.content.content_type==='code'&&!f.blocks.length)add(mid,'code-content',t,++count,EXT[String(m.content.language||'').toLowerCase()]||'txt');
  // Plain SVG is an asset, not proof of a whole interactive source.
  if(!f.blocks.length&&!msg.hasNativeDIL&&!/\{@body\b|DIL\.useState/.test(t)){
    for(const match of t.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg\s*>/gi))add(mid,'svg-fragment',match[0],++count,'svg.txt');
  }
 }
 const appIds=new Set();for(const p of strings)for(const tag of p.text.matchAll(/<AppBlock\b[^>]*>/gi)){const idMatch=/\bapp_block_id\s*=\s*(["'])([^"']+)\1/i.exec(tag[0]);if(idMatch)appIds.add(idMatch[2]);}
 const exportedApps=new Set();
 for(const ref of Array.isArray(m.metadata?.content_references)?m.metadata.content_references:[]){const d=ref?.data; if(ref?.type==='client_defined_widget'&&typeof d?.app_block_id==='string'&&appIds.has(d.app_block_id)&&typeof d.content==='string'&&d.content.trim()&&String(d.language||'html').toLowerCase()==='html'&&!exportedApps.has(d.app_block_id)){add(mid,'appblock-html',d.content,++count,'html.txt');exportedApps.add(d.app_block_id);}}
 unmatchedAppBlocks+=appIds.size-exportedApps.size;
 }
 if(!messages.length)throw Error('No accessible visible conversation messages.');
 const active=activeKeys.filter(k=>allowedNodes.has(k));
 return {conversationId:id,title:typeof c.title==='string'?c.title:'ChatGPT conversation',allBranches,active,messages,sources,counts:{visibleMessages:messages.length,activeMessages:active.length,omittedNodes:selected.length-messages.length,objectsNotExported,attachmentRefs,unclosedFences,unmatchedAppBlocks}};
}
async function digest(value){const b=enc.encode(value);const h=globalThis.crypto?.subtle;return {bytes:b.length,sha256:h?Array.from(new Uint8Array(await h.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join(''):null};}
async function makeArchive(s,sourceOnly){const entries=[],idx=[];
 for(const x of s.sources){entries.push([x.path,x.text]);idx.push({path:x.path,kind:x.kind,messageId:x.messageId,...await digest(x.text),classification:'original available string or block slice; complete artifact unverified'});}
 // Source-only contains source candidates and IDs, never the unrelated conversation text.
 if(!sourceOnly){const {sources,...conversation}=s;entries.push(['conversation.json',JSON.stringify(conversation,null,2)]);const byId=new Map(s.messages.map(m=>[m.nodeId,m]));const text=s.active.map(n=>byId.get(n)).filter(Boolean).map(m=>'## '+m.role+' · '+m.messageId+'\n\n'+m.parts.map(p=>p.text).join('\n')).join('\n\n---\n\n');entries.push(['active-branch.md',text]);}
 entries.push(['source-index.json',JSON.stringify({conversationId:s.conversationId,sources:idx},null,2)]);
 const receipt={version:VERSION,mode:sourceOnly?'source-only':'conversation',scope:s.allBranches?'selected conversation, all available visible branches':'selected conversation, active visible branch',conversationId:s.conversationId,counts:s.counts,sourceCandidates:idx.length,verifiedCompleteArtifacts:0,excluded:'system and hidden/non-final messages; nontext part contents; unrelated conversations; session data; attachments themselves',warning:'Source candidates may include rendered markup or partial text. Missing source is not proof of deletion. No binary attachments downloaded. All raw source saved as inert files; inspect before reuse.'};
 entries.push(['recovery-report.json',JSON.stringify(receipt,null,2)]);
 const manifest=[];for(const [path,text] of entries)manifest.push({path,...await digest(text)});
 entries.push(['manifest.json',JSON.stringify({version:VERSION,entries:manifest},null,2)]);
 return entries;
}
// One click, one same-origin session check and one selected conversation request.
// Session credentials remain ephemeral, never persisted, logged, or put into an archive.
async function fetchCurrent(f,id,signal){
 if(!UUID.test(id))throw Error('Invalid conversation ID.');
 const opts={credentials:'same-origin',cache:'no-store',redirect:'error',signal};
 const sr=await f('/api/auth/session',opts);if(!sr.ok)throw Error('Session unavailable (HTTP '+sr.status+'). Import a selected export instead.');
 const session=await sr.json();const headers={Accept:'application/json'};
 if(typeof session.accessToken==='string'&&session.accessToken)headers.Authorization='Bearer '+session.accessToken;
 const r=await f('/backend-api/conversation/'+id,{...opts,headers});if(!r.ok)throw Error('Conversation unavailable (HTTP '+r.status+'). No retry or alternate account attempted. Import JSON instead.');
 const data=await r.json(),c=data?.conversation??data;return c;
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

if(typeof document==='undefined'){if(typeof module==='object')module.exports={routeId,collectConversation,makeArchive,fetchCurrent,zip,fences};return;}
if(location.origin!=='https://chatgpt.com'||window.top!==window||document.getElementById('crystal-conversation-recovery-structured'))return;
const host=document.createElement('div');host.id='crystal-conversation-recovery-structured';document.body.append(host);const sh=host.attachShadow({mode:'open'});
sh.innerHTML='<style>:host{position:fixed;bottom:5rem;left:1rem;z-index:2147483645;color:#dce9de;font:15px/1.5 system-ui}section{max-width:min(22rem,calc(100vw - 3rem));max-height:65vh;overflow:auto;background:#172a21;border:1px solid #779680;padding:1rem;border-radius:.65rem;margin-bottom:.35rem}section[hidden]{display:none}button{font:inherit;color:inherit;background:#2b4837;border:1px solid #779680;padding:.7rem;border-radius:.5rem;margin:.25rem 0;min-height:44px;cursor:pointer}button:disabled{opacity:.55}button:focus-visible{outline:2px solid white}label{display:block}p{margin:.4rem 0}#status{overflow-wrap:anywhere}#panel button{display:block;width:100%}</style><section id="panel" hidden><strong>Crystal Conversation Recovery · Beta 1</strong><p>Current regular ChatGPT chat only. Local download; no uploads or background tracking.</p><label><input type="checkbox" id="branches" checked> Include all available branches of this conversation</label><button id="full">Download entire conversation</button><button id="source">Download all source code only</button><details><summary>Import conversation JSON instead</summary><input type="file" id="import" accept=".json,application/json"><p>Use a JSON export containing this exact conversation if direct access is unavailable.</p></details><p id="status" role="status">No capture started.</p></section><button id="open" aria-expanded="false" aria-controls="panel">Crystal Recovery</button>';
const $=id=>sh.getElementById(id),panel=$('panel'),open=$('open'),status=$('status'),full=$('full'),source=$('source'),input=$('import');let openedRoute=null;
open.onclick=()=>{panel.hidden=!panel.hidden;open.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){openedRoute=location.pathname;input.value='';status.textContent=routeId(openedRoute)?'Ready. Choose one export.':'Open a regular ChatGPT conversation first.';}};
sh.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;open.setAttribute('aria-expanded','false');open.focus();}});
async function download(sourceOnly){
 const target=location.pathname,id=routeId(target);if(!id){status.textContent='Open a regular ChatGPT conversation (not Dot or shared preview).';return;}
 if(openedRoute!==target){input.value='';openedRoute=target;status.textContent='Chat changed. Review and press the export button again.';return;}
 full.disabled=source.disabled=true;let timer;try{
 const picked=input.files[0];let data,via;
 if(picked){if(picked.size>250*1024*1024)throw Error('JSON file exceeds pilot safety limit. Select one conversation shard.');data=JSON.parse(await picked.text());via='imported JSON';}
 else{status.textContent='Reading this selected conversation…';const controller=new AbortController();timer=setTimeout(()=>controller.abort(),45000);data=await fetchCurrent(window.fetch.bind(window),id,controller.signal);via='current chat response';}
 if(location.pathname!==target)throw Error('Chat changed during capture. Nothing downloaded.');
 const s=collectConversation(data,id,$('branches').checked,!picked);const entries=await makeArchive(s,sourceOnly);
 if(location.pathname!==target)throw Error('Chat changed before download. Nothing downloaded.');
 const url=URL.createObjectURL(zip(entries)),a=document.createElement('a');a.href=url;a.download='crystal-'+(sourceOnly?'source':'conversation')+'-'+id.slice(0,8)+'-'+Date.now()+'.zip';a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 status.textContent='Download requested from '+via+': '+s.counts.visibleMessages+' accessible messages · '+s.sources.length+' source candidates. '+(s.sources.length?'Completeness unverified.':'No source found; see report.')+' No upload.';
 }catch(e){status.textContent=e?.name==='AbortError'?'Request timed out. Import conversation JSON instead.':String(e?.message||'Export failed.');}finally{clearTimeout(timer);full.disabled=source.disabled=false;}}
full.onclick=()=>download(false);source.onclick=()=>download(true);
})();

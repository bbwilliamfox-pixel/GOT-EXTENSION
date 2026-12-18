(()=>{
'use strict';
const selector='[data-message-author-role]';
const themes={native:'',midnight:'background:#101218!important;color:#e5e7eb!important;',paper:'background:#f4efe4!important;color:#28251f!important;'};
let style;
const clamp=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):fallback;
function appearance(size,width,theme){
 size=clamp(size,12,32,16);width=clamp(width,280,1200,760);theme=Object.hasOwn(themes,theme)?theme:'native';
 style ||= document.createElement('style');
 style.textContent=selector+'{font-size:'+size+'px!important;max-width:min(100%,'+width+'px)!important;margin-inline:auto!important;'+themes[theme]+'} '+selector+' .markdown{font-size:inherit!important;color:inherit!important;}';
 if(!style.isConnected)document.head.append(style);
 GM_setValue('qe-appearance',{size,width,theme});
}
function reset(){style?.remove();GM_setValue('qe-appearance',null);}
function markdown(n){
 if(n.nodeType===3)return n.textContent;
 if(n.nodeType!==1||n.matches('button,script,style,svg,[aria-hidden=true],.sr-only'))return '';
 const tag=n.tagName.toLowerCase(), body=()=>Array.from(n.childNodes,markdown).join('');
 if(tag==='pre'){const s=(n.querySelector('code')||n).textContent;const fence='\x60'.repeat(Math.max(3,...Array.from(s.matchAll(/\x60+/g),m=>m[0].length+1)));return '\n\n'+fence+'\n'+s+'\n'+fence+'\n\n';}
 if(tag==='img')return '[Image: '+(n.alt||'untitled')+']';
 if(tag==='a'){const href=n.href;return /^https?:\/\//i.test(href)?'['+body().replace(/]/g,'\\]')+'](<'+href.replace(/>/g,'%3E')+'>)':body();}
 if(/^h[1-6]$/.test(tag))return '\n\n'+'#'.repeat(Number(tag[1]))+' '+body()+'\n\n';
 if(tag==='strong'||tag==='b')return '**'+body()+'**';
 if(tag==='em'||tag==='i')return '*'+body()+'*';
 if(tag==='br')return '\n';
 if(tag==='li')return '\n- '+body();
 if(tag==='p'||tag==='blockquote'||tag==='ul'||tag==='ol')return '\n\n'+body()+'\n\n';
 return body();
}
function exportChat(){
 const seen=new Set(), nodes=Array.from(document.querySelectorAll(selector)).filter(n=>!n.parentElement?.closest(selector)).filter(n=>{const id=n.getAttribute('data-message-id');if(id&&seen.has(id))return false;if(id)seen.add(id);return true;});
 if(!nodes.length)return 'No loaded messages found';
 const content='# '+document.title+'\n\nPartial archive: loaded messages only. Images represented by labels; interactive artifacts may be incomplete.\n\n'+nodes.map(n=>'## '+n.getAttribute('data-message-author-role')+'\n\n'+markdown(n).trim()).join('\n\n---\n\n');
 const url=URL.createObjectURL(new Blob([content],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='chat-'+new Date().toISOString().replace(/[:.]/g,'-')+'.md';document.body.append(a);try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}return nodes.length+' loaded messages exported (partial archive)';
}
window.qeLibrary={appearance,reset,exportChat};
const saved=GM_getValue('qe-appearance',null);if(saved&&typeof saved==='object')appearance(saved.size,saved.width,saved.theme);
})();
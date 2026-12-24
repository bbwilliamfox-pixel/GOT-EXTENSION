const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2],'utf8');
assert(src.includes('id="manualContinue"'),'Manual Continue button absent');
const match=src.match(/\/\/ BEGIN MANUAL CONTINUE\n([\s\S]*?)\/\/ END MANUAL CONTINUE/);
assert(match,'Manual handler absent');
function fixture(opts={}){
 function Textarea(){this._value=opts.draft||'';} Object.defineProperty(Textarea.prototype,'value',{get(){return this._value},set(v){this._value=v}}); Textarea.prototype.focus=function(){};Textarea.prototype.dispatchEvent=function(){};let sent=[],notices=[],timers=[],now=0,editor=opts.textarea?new Textarea():{value:opts.draft||'',focus(){},dispatchEvent(){}},route={href:'https://chatgpt.com/c/test'},status={textContent:''},button={disabled:false,addEventListener(_,f){this.click=f}};
 let send={disabled:false,getAttribute(){return null},click(){sent.push(editor.value);editor.value='';}};
 const settings={busy:!!opts.busy,attached:!!opts.attached,active:!!opts.active,competing:!!opts.competing,refused:!!opts.refused};
 editor.closest=()=>({querySelector(){return settings.attached?{}:null}});
 const ctx={console,active:settings.active,competingCrystal:()=>settings.competing,generating:()=>settings.busy,findEditor:()=>opts.missing?null:editor,readEditor:e=>e?.value.trim()||'',matchesPrompt:(e,p)=>e.value.trim()===p,sendButton:()=>opts.noSend?null:send,location:route,Date:{now:()=>now},performance:{now:()=>now},setTimeout:(f,ms)=>timers.push([f,ms]),HTMLTextAreaElement:Textarea,Event:function(){},document:{execCommand(){editor.value='Continue';if(opts.routeChange)route.href+='changed';},querySelectorAll:()=>settings.refused?[{getClientRects:()=>[1],textContent:'rate limit reached'}]:[]},$:id=>id==='manualContinue'?button:status};
 vm.runInNewContext(match[1],ctx);
 function flush(){let n=0;while(timers.length&&n++<100){const [fn,ms]=timers.shift();now+=ms;fn()}}
 return {sent,editor,status,button,flush,settings};
}
let f=fixture();f.flush();assert.deepEqual(f.sent,[]);f.button.click();f.flush();assert.deepEqual(f.sent,['Continue']);f.flush();assert.deepEqual(f.sent,['Continue']);console.log('PASS one click, no autonomous sends');f=fixture({textarea:true});f.button.click();f.flush();assert.deepEqual(f.sent,['Continue']);console.log('PASS native textarea setter');
for(const [name,opt] of Object.entries({draft:{draft:'unsent'},generation:{busy:true},attachment:{attached:true},active:{active:true},competing:{competing:true},refusal:{refused:true},missing:{missing:true}})){f=fixture(opt);f.button.click();f.flush();assert.deepEqual(f.sent,[],name);assert.equal(f.editor.value,opt.draft||'',name);console.log('PASS '+name+' preserved / blocked')}
f=fixture({noSend:true});f.button.click();f.flush();assert.deepEqual(f.sent,[]);assert.equal(f.editor.value,'Continue');console.log('PASS unavailable send leaves draft, no retry');
f=fixture({routeChange:true});f.button.click();f.flush();assert.deepEqual(f.sent,[]);console.log('PASS navigation cancels');
f=fixture();f.button.click();f.button.click();f.flush();assert.deepEqual(f.sent,['Continue']);console.log('PASS double-click guard');

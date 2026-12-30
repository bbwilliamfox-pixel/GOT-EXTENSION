// ==UserScript==
// @name         Glasstrove Screen Fit
// @namespace    crystal.glasstrove.screenfit
// @version      0.1.0-test.4
// @description  Optional one-tap measured native For You screen fit with verified app-shell minimum correction. Default off; reversible.
// @match        https://www.tiktok.com/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==
(function(){'use strict';
// Measured one-click feed-only fit. No root/body scrolling policy or media writes.
function planGeometry(g){
 const v=g?.viewport,o=g?.outer,p=g?.page,c=g?.column,f=g?.feed,h=g?.host;
 if(!v||!o||![p,c,f,h].every(r=>r&&[r.top,r.bottom,r.width,r.height].every(Number.isFinite))||!Number.isFinite(v.height)||!Number.isFinite(v.offsetTop)||Math.abs((v.scale||1)-1)>.03||!Number.isFinite(o.scrollTop)||!['scroll','auto','overlay'].includes(g.overflow)||!String(g.snap).includes('y')||g.cards<2||g.cards>64)return null;
 if(Math.abs(h.top-f.top)>2||Math.abs(h.bottom-f.bottom)>2||Math.abs(h.width-f.width)>2)return null;
 const upper=c.top-p.top,lower=p.bottom-c.bottom,padTop=f.top-c.top,padBottom=c.bottom-f.bottom;
 if([upper,lower,padTop,padBottom].some(n=>n<0||n>36))return null;
 const unscrolledTop=p.top+o.scrollTop;if(unscrolledTop<-2||unscrolledTop>v.height/3)return null;
 const pageHeight=Math.floor(v.offsetTop+v.height-Math.max(v.offsetTop,unscrolledTop));
 const columnHeight=Math.floor(pageHeight-upper-lower),feedHeight=Math.floor(columnHeight-padTop-padBottom);
 if(feedHeight<220||f.width<150)return null;return {pageHeight,columnHeight,feedHeight,hostHeight:feedHeight,padTop,padBottom};
}
function postcondition(before,after){
 const g=after.geometry,v=g.viewport,target=planGeometry(before),fail=reason=>({ok:false,reason});
 if(!target||!g?.outer||g.outer.range>2)return fail('Outer document scroll remains');
 if(Math.abs(g.shellHeight-target.pageHeight)>2||Math.abs(g.shellMinimum-target.pageHeight)>2||Math.abs(g.rowHeight-target.pageHeight)>2||Math.abs(g.sidebarWidth-before.sidebarWidth)>2)return fail('Native app shell or sidebar width changed unexpectedly');
 if(!['scroll','auto','overlay'].includes(g.overflow)||!String(g.snap).includes('y')||after.innerRange<24)return fail('Native feed scroll/snap no longer verified');
 if(after.active!==before.active||after.source!==before.source)return fail('Active native card or media changed');
 if(!Number.isFinite(before.anchorOffset)||!Number.isFinite(g.anchorOffset)||Math.abs(before.anchorOffset-g.anchorOffset)>2)return fail('Native card anchor offset changed');
 if(Math.abs(g.page.height-target.pageHeight)>2||Math.abs(g.column.height-target.columnHeight)>2||Math.abs(g.feed.height-target.feedHeight)>2||Math.abs(g.host.height-target.hostHeight)>2)return fail('Measured size did not reach target');
 for(const k of ['heart','comments','save','share','more','play','captions','volume','speed','seek']){const r=after.controlBounds?.[k];if(!r||r.width<=0||r.height<=0||r.left<v.offsetLeft-2||r.right>v.offsetLeft+v.width+2||r.top<v.offsetTop-2||r.bottom>v.offsetTop+v.height+2)return fail('Native '+k+' geometry not verified inside viewport')}
 return {ok:true,reason:'Outer scroll resolved; native controls fit; native inner scroll and current card preserved (geometry only).'};
}
function createMeasuredFit({document:d,window:w,status=()=>{}}){
 const SEL={page:'#main-content-homepage_hot',column:'[data-e2e="anchoring-player-column"]',feed:'#column-list-container',host:'[data-e2e="anchoring-chrome-host"]',card:'article[data-e2e="recommend-list-item-container"]',player:'[data-e2e="feed-video"]'},MARK='data-gt-measured-fit',token='gtm-'+Math.random().toString(36).slice(2);let state=null,frame=0,reads=0,last=null;
 const one=(r,s)=>{const a=r?.querySelectorAll(s);return a?.length===1?a[0]:null};
 const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};
 function shellLayout(page,outer,v){const row=page?.parentElement,shell=row?.parentElement;if(!row||!shell||shell===d.body||shell===d.documentElement||shell.parentElement!==d.body)return null;
 const rc=w.getComputedStyle(row),sc=w.getComputedStyle(shell),pr=rect(page),rr=rect(row),sr=rect(shell);
 if(rc.display!=='flex'||rc.flexDirection!=='row'||rc.position!=='static'||rc.flexGrow!=='1'||rc.flexShrink!=='1'||sc.display!=='flex'||sc.flexDirection!=='column'||sc.position!=='static'||sc.boxSizing!=='border-box'||sc.maxHeight!=='none'||[sc.paddingTop,sc.paddingBottom,sc.marginTop,sc.marginBottom].some(x=>x!=='0px'))return null;
 if(row.children.length!==2||shell.children.length!==12||![...row.children].includes(page)||![...shell.children].includes(row))return null;
 const sidebar=[...row.children].find(n=>n!==page),side=rect(sidebar);if(!side||side.height<220||side.width<=0||side.width>v.width/3||Math.abs(side.left-rr.left)>2||Math.abs(side.right-pr.left)>2||Math.abs(pr.right-rr.right)>2||Math.abs(rr.width-sr.width)>2||Math.abs(sr.width-v.width)>2||Math.abs(rr.top-sr.top)>2||Math.abs(pr.top-rr.top)>2)return null;
 if([...shell.children].some(n=>n!==row&&rect(n).height>2))return null;
 const min=/^\d+(?:\.\d+)?px$/.test(sc.minHeight)?Number.parseFloat(sc.minHeight):NaN;if(!Number.isFinite(min))return null;
 const owned=shell.getAttribute(MARK)===token+'-shell';if(!owned){const expected=Math.floor(v.offsetTop+v.height-Math.max(v.offsetTop,pr.top+outer.scrollTop));const excess=outer.scrollHeight-outer.clientHeight;if(excess<=2||min-expected<=2||Math.abs(min-sr.height)>2||Math.abs(rr.height-sr.height)>2||Math.abs(pr.height-sr.height)>2||Math.abs((min-expected)-excess)>2)return null;}
 return {shell,row,sidebar,minimum:min,rect:sr,rowRect:rr,sideRect:side};
 }
 function snapshot(){reads++;if(d.hidden||!/^\/(?:foryou\/?)?$/.test(w.location.pathname)||d.querySelector('[role="dialog"][aria-modal="true"]')||d.activeElement?.matches?.('input,textarea,[contenteditable="true"]'))return null;
 const page=one(d,SEL.page),column=one(page,SEL.column),feed=one(column,SEL.feed),host=one(column,SEL.host),outer=d.scrollingElement;if(!page||!column||!feed||!host||!outer||feed===outer||!page.contains(column)||!column.contains(feed)||!column.contains(host))return null;
 const cards=[...feed.children].filter(x=>x.matches(SEL.card));if(cards.length<2||cards.length>64)return null;const vv=w.visualViewport,v={width:vv?.width||w.innerWidth,height:vv?.height||w.innerHeight,offsetTop:vv?.offsetTop||0,offsetLeft:vv?.offsetLeft||0,scale:vv?.scale||1},fr=rect(feed);const candidates=[];
 for(const card of cards){const player=one(card,SEL.player),video=one(player,'video');if(!video?.currentSrc)continue;const r=rect(card),area=Math.max(0,Math.min(r.bottom,v.offsetTop+v.height,fr.bottom)-Math.max(r.top,v.offsetTop,fr.top))*Math.max(0,Math.min(r.right,v.offsetLeft+v.width,fr.right)-Math.max(r.left,v.offsetLeft,fr.left));if(area>4096)candidates.push({card,video,area,source:video.currentSrc})}
 candidates.sort((a,b)=>b.area-a.area);if(!candidates.length||candidates[1]?.area>=candidates[0].area*.82)return null;const a=candidates[0],css=w.getComputedStyle(feed),controlBounds={};const hooks={heart:'[data-e2e="like-icon"]',comments:'[data-e2e="comment-icon"]',save:'[data-e2e="favorite-icon"]',share:'[data-e2e="share-icon"]',more:'button[data-e2e="more-menu-icon"][data-more-menu-item-id]',play:'button[data-e2e="anchoring-playback-control-play"]',captions:'button[data-e2e="cinema-playback-control-captions"]',volume:'[data-e2e="cinema-playback-control-volume"]',speed:'[data-e2e="cinema-playback-control-speed"]',seek:'[data-e2e="anchoring-progress-bar"]'};
 for(const [k,s] of Object.entries(hooks)){const n=one(host,s),b=k==='seek'?n:n&&(n.closest('button')||one(n,'button')||n);controlBounds[k]=rect(b)}
 const layout=shellLayout(page,outer,v);if(!layout)return null;const geometry={shellHeight:layout.rect.height,shellMinimum:layout.minimum,rowHeight:layout.rowRect.height,sidebarWidth:layout.sideRect.width,viewport:v,outer:{range:Math.max(0,outer.scrollHeight-outer.clientHeight),scrollTop:outer.scrollTop},page:rect(page),column:rect(column),feed:fr,host:rect(host),snap:css.scrollSnapType,overflow:css.overflowY,cards:cards.length,active:a.card,source:a.source,anchorOffset:rect(a.card).top-fr.top};
 return {geometry,innerRange:Math.max(0,feed.scrollHeight-feed.clientHeight),active:a.card,source:a.source,controlBounds,nodes:{page,column,feed,host,shell:layout.shell},layout:{row:layout.row,sidebar:layout.sidebar}}}
 const sameNodes=(a,b)=>a&&b&&Object.keys(a).every(k=>a[k]===b[k]);
 function restore(reason='Native screen restored.'){if(frame)w.cancelAnimationFrame(frame);frame=0;const old=state;state=null;if(old){old.sheet.remove();for(const [k,n] of Object.entries(old.nodes))if(n.getAttribute(MARK)===token+'-'+k)n.removeAttribute(MARK);for(const ev of ['resize','orientationchange','popstate','hashchange','pagehide'])w.removeEventListener(ev,ev==='resize'||ev==='orientationchange'?resize:route);w.visualViewport?.removeEventListener?.('resize',resize);w.navigation?.removeEventListener?.('currententrychange',route)}last={ok:false,reason,reads};status(last)}
 const route=()=>restore('Navigation changed; native screen restored.');
 const viewportKey=s=>JSON.stringify(s.geometry.viewport);
 function css(t){const a=k=>'['+MARK+'="'+token+'-'+k+'"]',height=n=>'box-sizing:border-box!important;height:'+n+'px!important;max-height:'+n+'px!important;min-height:0!important;';return a('shell')+'{min-height:'+t.pageHeight+'px!important;}'+a('page')+'{'+height(t.pageHeight)+'}'+a('column')+'{'+height(t.columnHeight)+'}'+a('feed')+'{'+height(t.feedHeight)+'}'+a('host')+'{'+height(t.hostHeight)+'}'+a('feed')+' > '+SEL.card+'{box-sizing:border-box!important;height:'+t.feedHeight+'px!important;min-height:'+t.feedHeight+'px!important;max-height:'+t.feedHeight+'px!important;}'+a('feed')+' > '+SEL.card+' > [class*="DivContentFlexLayout"],'+a('feed')+' > '+SEL.card+' '+SEL.player+'{box-sizing:border-box!important;height:100%!important;max-height:100%!important;min-height:0!important}'+a('feed')+' > '+SEL.card+' '+SEL.player+' video{max-height:100%!important;max-width:100%!important;object-fit:contain!important}'}
 function verify(before){frame=0;if(!state)return;const a=snapshot();if(!a||!sameNodes(state.nodes,a.nodes)||!sameNodes(state.layout,a.layout)){restore('Native feed structure changed; fit restored.');return}const result=postcondition(before.geometry,a);if(!result.ok){restore(result.reason+(result.reason==='Outer document scroll remains'?' ('+Math.round(a.geometry.outer.range)+'px)':'')+'; native screen restored.');return}last={...result,reads,outerRange:a.geometry.outer.range,innerRange:a.innerRange,fit:state.target,controlBounds:a.controlBounds};status(last)}
 function apply(before,target){if(!state)return;state.target=target;state.key=viewportKey(before);state.sheet.textContent=css(target);if(frame)w.cancelAnimationFrame(frame);frame=w.requestAnimationFrame(()=>{frame=w.requestAnimationFrame(()=>verify(before))})}
 function resize(){if(!state||frame)return;const key=JSON.stringify({width:w.visualViewport?.width||w.innerWidth,height:w.visualViewport?.height||w.innerHeight,offsetTop:w.visualViewport?.offsetTop||0,offsetLeft:w.visualViewport?.offsetLeft||0,scale:w.visualViewport?.scale||1});if(key===state.key)return;frame=w.requestAnimationFrame(()=>{frame=0;if(!state)return;const before=snapshot(),target=before&&planGeometry(before.geometry);if(!target||!sameNodes(state.nodes,before.nodes)||!sameNodes(state.layout,before.layout)){restore('Viewport changed beyond supported layout.');return}apply(before,target)})}
 function enable(e){if(e?.isTrusted!==true)return false;if(state)return true;const a=snapshot(),target=a&&planGeometry(a.geometry);if(!target||a.innerRange<24||Object.values(a.nodes).some(n=>n.hasAttribute(MARK))){last={ok:false,reason:'Exact native layout not verified; no changes.',reads};status(last);return false}
 if(a.geometry.outer.range<=2&&Math.abs(a.geometry.page.height-target.pageHeight)<=2&&Math.abs(a.geometry.feed.height-target.feedHeight)<=2){last={...postcondition(a.geometry,a),reads};status(last);return false}
 const sheet=d.createElement('style');for(const [k,n] of Object.entries(a.nodes))n.setAttribute(MARK,token+'-'+k);(d.head||d.documentElement).append(sheet);state={sheet,nodes:a.nodes,layout:a.layout,key:null,target};for(const ev of ['resize','orientationchange','popstate','hashchange','pagehide'])w.addEventListener(ev,ev==='resize'||ev==='orientationchange'?resize:route);w.visualViewport?.addEventListener?.('resize',resize);w.navigation?.addEventListener?.('currententrychange',route);apply(a,target);return true}
 return {enable,restore,isEnabled:()=>!!state,diagnostic:()=>({reads,...last})};
}
function mountMeasuredFit(d,w){
 const isFeed=()=>/^\/(?:foryou\/?)?$/.test(w.location.pathname);
 if(!isFeed()||w.top!==w||!d.body||d.getElementById('glasstrove-measured-fit-control'))return;
 const host=d.createElement('aside');host.id='glasstrove-measured-fit-control';host.style.cssText='position:fixed;right:max(8px,env(safe-area-inset-right));top:calc(max(8px,env(safe-area-inset-top)) + 56px);z-index:2147483645;max-width:min(240px,calc(100vw - 16px));pointer-events:none';
 const shadow=host.attachShadow({mode:'closed'});shadow.innerHTML='<style>:host{all:initial;color-scheme:dark;font:13px system-ui}button{pointer-events:auto;display:block;margin-left:auto;border:1px solid #849b90;border-radius:9px;padding:8px 12px;min-height:44px;min-width:74px;background:#233a32;color:#eff8f1;font:600 13px system-ui;touch-action:manipulation}button:focus-visible{outline:2px solid #d9e9c5}p{pointer-events:none;display:none;max-width:225px;padding:6px;margin:5px 0;background:#172923;color:#e3f2e7;border-radius:7px;overflow-wrap:anywhere}p:not(:empty){display:block}</style><button id="fit" type="button" aria-label="Fit native TikTok screen" aria-pressed="false">Fit screen</button><p id="status" role="status" aria-live="polite"></p>';
 const b=shadow.getElementById('fit'),p=shadow.getElementById('status'),fit=createMeasuredFit({document:d,window:w,status:r=>{p.textContent=r.reason;render()}});
 function render(){b.textContent=fit.isEnabled()?'Restore native':'Fit screen';b.setAttribute('aria-pressed',String(fit.isEnabled()));b.setAttribute('aria-label',fit.isEnabled()?'Restore native TikTok screen':'Fit native TikTok screen')}
 b.addEventListener('click',e=>{if(e.isTrusted!==true)return;if(fit.isEnabled())fit.restore();else fit.enable(e);render()});
 function route(){if(!isFeed()){if(fit.isEnabled())fit.restore('Navigation changed.');host.hidden=true}else host.hidden=false}
 w.addEventListener('popstate',route);w.addEventListener('hashchange',route);w.navigation?.addEventListener?.('currententrychange',route);
 d.body.append(host);render();
}

mountMeasuredFit(document,window);
})();

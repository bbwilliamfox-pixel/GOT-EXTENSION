import sys, pathlib
from playwright.sync_api import sync_playwright
src=pathlib.Path(sys.argv[1]).read_text()
html="""<!doctype html><main><article data-message-author-role="assistant">Previous answer</article><form data-testid="composer"><textarea id="prompt-textarea"></textarea><button type="button" data-testid="send-button" disabled>Send</button></form></main><script>
window.sent=[]; const editor=document.querySelector('textarea');const send=document.querySelector('[data-testid=send-button]');
editor.oninput=()=>{send.disabled=!editor.value.trim()||window.disableSend};
send.onclick=()=>{window.sent.push(editor.value);editor.value='';send.disabled=true;};
</script>"""
mock="""window.GM_getValue=(k,d)=>d;window.GM_setValue=()=>{};window.GM_setClipboard=()=>{};window.GM_registerMenuCommand=()=>{};"""
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
 def make():
  page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
  page.route('**/*',lambda r:r.fulfill(status=200,content_type='text/html',body=html) if r.request.url=='https://chatgpt.com/c/test-fixture' else r.abort())
  page.goto('https://chatgpt.com/c/test-fixture')
  page.evaluate(mock);page.add_script_tag(content=src)
  return page
 def btn(pg):return pg.locator('#crystal-two-door-beta').get_by_role('button',name='Continue',exact=True)
 def vals(pg):return pg.evaluate('({sent:window.sent,draft:document.querySelector("textarea").value})')
 pg=make()
 assert btn(pg).count()==1 and btn(pg).is_visible(),'Manual Continue button absent from collapsed widget'
 pg.wait_for_timeout(1300); assert vals(pg)=={'sent':[],'draft':''},'Automatic send'
 btn(pg).click();pg.wait_for_timeout(800);assert vals(pg)=={'sent':['Continue'],'draft':''},vals(pg)
 pg.wait_for_timeout(1500);assert vals(pg)['sent']==['Continue'],'Repeated send without click'
 pg.close();print('PASS: visible on load; one click sends literal Continue once; no automatic send')
 pg=make();pg.locator('#prompt-textarea').fill('My unsent draft');btn(pg).click();pg.wait_for_timeout(800);assert vals(pg)=={'sent':[],'draft':'My unsent draft'};pg.close();print('PASS: preserves existing draft')
 pg=make();pg.evaluate("""()=>{const b=document.createElement('button');b.setAttribute('data-testid','stop-button');b.textContent='Stop';document.body.append(b)}""");btn(pg).click();pg.wait_for_timeout(800);assert vals(pg)=={'sent':[],'draft':''};pg.close();print('PASS: no send during generation')
 pg=make();pg.evaluate("""()=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Remove attachment');b.textContent='Remove attachment';document.querySelector('form').append(b)}""");btn(pg).click();pg.wait_for_timeout(800);assert vals(pg)=={'sent':[],'draft':''};pg.close();print('PASS: preserves attached files')
 pg=make();pg.evaluate('window.disableSend=true');btn(pg).click();pg.wait_for_timeout(1600);assert vals(pg)=={'sent':[],'draft':'Continue'};pg.close();print('PASS: unavailable send leaves draft, no retry')
 pg=make();pg.evaluate("""()=>{document.querySelector('textarea').addEventListener('input',()=>history.pushState({},'', '/c/changed'))}""");btn(pg).click();pg.wait_for_timeout(800);assert vals(pg)['sent']==[];pg.close();print('PASS: route change cancels send')
 pg=make();pg.evaluate("""()=>{let b=document.querySelector('#crystal-two-door-beta').shadowRoot.getElementById('manualContinue');b.click();b.click()}""");pg.wait_for_timeout(800);assert vals(pg)['sent']==['Continue'];pg.close();print('PASS: double-click does not duplicate submission')
 browser.close()

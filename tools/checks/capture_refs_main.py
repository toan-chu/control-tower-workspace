# Same as capture_refs_pages.py, for Main (laptop) and Phone in VI and EN.
COMMAND, SHELL_DIR, RUNTIME_DIR, WORK_DIR = "<command>", "<shellDir>", "<runtimeDir>", "<workDir>"
TYPE_FILES, PROJECT = "<type files folder>", "<folder holding the 24 .dc.html files + canvas.json>"
import json, os, subprocess, tempfile
from playwright.sync_api import sync_playwright
os.environ.setdefault("NO_PROXY", "127.0.0.1,localhost"); os.environ.pop("NODE_OPTIONS", None)
out = tempfile.mkdtemp(prefix="ref-", dir=WORK_DIR)
FONTS=open('tests/ref/fonts-test.css').read()
SER='''()=>{document.querySelectorAll('canvas').forEach(c=>{try{const i=document.createElement('img');i.src=c.toDataURL();i.style.cssText=c.style.cssText;i.width=c.clientWidth;i.height=c.clientHeight;i.setAttribute('style',(c.getAttribute('style')||'')+';width:'+c.clientWidth+'px;height:'+c.clientHeight+'px');c.replaceWith(i)}catch(e){}});
document.querySelectorAll('script').forEach(s=>s.remove());
document.querySelectorAll('input,textarea').forEach(i=>{i.setAttribute('value',i.value);if(i.tagName==='TEXTAREA')i.textContent=i.value;});
return '<!doctype html>'+document.documentElement.outerHTML}'''
serve = subprocess.Popen([COMMAND, "serve", TYPE_FILES, "--shell-dir", SHELL_DIR, "--runtime-dir", RUNTIME_DIR, "--contract", "0.2.47", "--caps-from-meta", "--project", PROJECT], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
try:
    ready = json.loads(serve.stdout.readline())
    with sync_playwright() as pw:
        b = pw.chromium.connect_over_cdp(ready["cdp"]); page = b.contexts[0].new_page()
        page.set_viewport_size({'width':1600,'height':1000})
        page.goto(ready["shellUrl"]); page.wait_for_timeout(14000)
        def find():
            m=p=None
            for f in page.frames:
                if f.url!='about:srcdoc': continue
                try: w,h,txt=f.evaluate("()=>[innerWidth,innerHeight,document.body.innerText.slice(0,400)]")
                except Exception: continue
                if w==1440 and 'Tiến trình' in txt or (w==1440 and 'Progress' in txt and 'Shipments' in txt): m=m or f
                if w==390 and h==844 and ('TRUSTANA' in txt) and ('Tiến trình' in txt or 'Progress' in txt): p=p or f
            return m,p
        res={}
        for lang in ['vi','en']:
            m,p=find()
            if lang=='en':
                for f in (m,p): f.evaluate("()=>{localStorage.setItem('ct-lang','en');window.dispatchEvent(new Event('ct-lang'))}")
                page.wait_for_timeout(2500); m,p=find()
            for name,f,w in [('Main_laptop',m,1440),('Phone',p,390)]:
                if not f: res[name+lang]='missing';continue
                f.add_style_tag(content=FONTS); page.wait_for_timeout(1200)
                html=f.evaluate(SER)
                fn=f'{out}/{name}_{lang}.html';open(fn,'w').write(html);res[name+lang]=fn
        for f in page.frames:
            if f.url=='about:srcdoc':
                try: f.evaluate("()=>localStorage.setItem('ct-lang','vi')")
                except Exception: pass
        print(json.dumps(res))
finally:
    serve.terminate(); serve.wait(timeout=10)

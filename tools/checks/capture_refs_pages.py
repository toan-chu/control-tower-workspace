# Capture reference DOM of every page from the real Claude Design viewer (artifact emulator).
# Needs the anthropic-skills:artifact-emulator skill in a cloud session. Fill the paths printed
# by its bootstrap step, and TYPE_FILES from emulator_type_files, then run with /usr/bin/python3 -I.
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
        M=[('BangLo',1440,lambda h,t:t.startswith('Lô hàng')),('ChiTietLo',1440,lambda h,t:t=='EXHANA26120004'),('YeuCauMoi',1440,lambda h,t:t=='Yêu cầu mới'),('DanhBa',1440,lambda h,t:t=='Danh bạ'),('FollowUp',1440,lambda h,t:t=='Follow-up'),('Case',1440,lambda h,t:t=='Bài học từ case'),('GopY',1440,lambda h,t:t=='Góp ý'),('Report',1440,lambda h,t:t=='' and h==1240),('CongThuc',1440,lambda h,t:t.startswith('Bảng tính giá')),
           ('PBangLo',390,lambda h,t:t.startswith('Lô hàng')),('PChiTiet',390,lambda h,t:t=='EXHANA26120004'),('PYeuCau',390,lambda h,t:t=='Yêu cầu mới'),('PDanhBa',390,lambda h,t:t=='Danh bạ'),('PFollowUp',390,lambda h,t:t=='Follow-up'),]
        res={}
        for name,W,ok in M:
            hit=None
            for f in page.frames:
                if f.url!='about:srcdoc': continue
                try: w,h,t=f.evaluate("()=>[innerWidth,innerHeight,((document.querySelector('h1')||{}).textContent||'').trim()]")
                except Exception: continue
                if w==W and ok(h,t): hit=f;break
            if not hit: res[name]='missing';continue
            hit.add_style_tag(content=FONTS); page.wait_for_timeout(600)
            fn=f'{out}/{name}_vi.html';open(fn,'w').write(hit.evaluate(SER));res[name]=fn
        for f in page.frames:
            if f.url=='about:srcdoc':
                try: f.evaluate("()=>localStorage.setItem('ct-lang','vi')")
                except Exception: pass
        print(json.dumps(res))
finally:
    serve.terminate(); serve.wait(timeout=10)

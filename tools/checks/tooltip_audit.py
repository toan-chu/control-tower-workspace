# Tooltip audit: in presentation mode, hover every [data-ex] block and report tooltips that are covered,
# off-screen, or pages showing "[object Object]", "undefined", "NaN", "{{". Server on :8080 first.
# Usage: python tools/checks/tooltip_audit.py vi|en [route ...]
import sys
from playwright.sync_api import sync_playwright
LAP=['dashboard','shipments','shipment','new-request','follow-up','contacts','cases','feedback','admin','price-sheet']
PH=['m','m/shipments','m/shipment','m/new-request','m/follow-up','m/contacts',]
routes=[r for r in (LAP+PH) if r in sys.argv[2:]] or LAP+PH
CHK=r'''(i)=>{const el=[...document.querySelectorAll('#app [data-ex]')].filter(e=>e.getBoundingClientRect().width>0)[i];
  const cs=getComputedStyle(el,'::after');const r=el.getBoundingClientRect();
  const top=parseFloat(cs.top),left=cs.left==='auto'?NaN:parseFloat(cs.left),right=parseFloat(cs.right),w=parseFloat(cs.width),h=parseFloat(cs.height);
  const x0=isNaN(left)?r.right-right-w:r.left+left;const y0=r.top+top;const label=(el.getAttribute('data-ex')||'').slice(0,45);
  if(x0<-1||x0+w>innerWidth+1)return 'OFFSCREEN: '+label;
  for(const [x,y] of [[x0+8,y0+8],[x0+w-8,y0+8],[x0+w/2,y0+h/2],[x0+8,y0+h-8],[x0+w-8,y0+h-8]]){if(y<0||y>innerHeight)continue;const hit=document.elementFromPoint(x,y);if(hit&&hit!==el&&!el.contains(hit))return 'COVERED: '+label+' by '+hit.tagName+'.'+String(hit.className).slice(0,25);}
  return null;}'''
TXT=r'''()=>{const bad=/\[object Object\]|undefined|NaN|\{\{/;const o=[];const t=document.getElementById('app').innerText;const m=t.match(/.{0,25}(\[object Object\]|undefined|NaN|\{\{).{0,25}/g);if(m)o.push('TEXT: '+m.slice(0,3).join(' | '));for(const f of document.querySelectorAll('#app input,#app textarea'))if(bad.test(f.value))o.push('FIELD: '+f.value.slice(0,50));return o;}'''
lang=sys.argv[1]
with sync_playwright() as p:
  b=p.chromium.launch(channel='chrome')
  for r in routes:
      w=390 if r.startswith('m') else 1440
      pg=b.new_page(viewport={'width':w,'height':844 if w==390 else 900})
      errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
      pg.add_init_script(f"localStorage.setItem('ct-lang','{lang}');localStorage.setItem('ct-explain','1')")
      pg.goto('http://localhost:8080/#/'+r);pg.wait_for_function("document.documentElement.dataset.ready");pg.wait_for_timeout(1800)
      pg.add_style_tag(content='*{transition:none!important;animation:none!important}.exon [data-ex]:hover::after{pointer-events:auto!important}')
      res=pg.evaluate(TXT)
      n=pg.evaluate("[...document.querySelectorAll('#app [data-ex]')].filter(e=>e.getBoundingClientRect().width>0).length")
      for i in range(n):
        loc=pg.locator('#app [data-ex]').filter(visible=True).nth(i) if False else None
        pg.evaluate("(i)=>{const el=[...document.querySelectorAll('#app [data-ex]')].filter(e=>e.getBoundingClientRect().width>0)[i];el.scrollIntoView({block:'center'});el.setAttribute('data-audit','1')}",i)
        box=pg.locator('[data-audit="1"]').bounding_box()
        pg.mouse.move(box['x']+min(20,box['width']/2),box['y']+min(20,box['height']/2));pg.wait_for_timeout(80)
        x=pg.evaluate(CHK,i);pg.evaluate("document.querySelector('[data-audit]').removeAttribute('data-audit')")
        if x:res.append(x)
      print(lang,r,'tips',n,'errors',len(errs),('OK' if not res else ''));[print('   ',x) for x in sorted(set(res))]
      pg.close()
  b.close()

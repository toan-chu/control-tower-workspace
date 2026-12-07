# Compare two builds in LIGHT mode (old on :8081, new on :8080), e.g. after theme.py, to prove nothing moved.
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
R=['dashboard','shipments','shipment','new-request','follow-up','contacts','cases','feedback','admin','price-sheet','m','m/shipments','m/shipment','m/new-request','m/follow-up','m/contacts',]
with sync_playwright() as p:
  b=p.chromium.launch(channel='chrome')
  for r in R:
    w=390 if r.startswith('m') else 1440;shots=[]
    for port in (8081,8080):
      pg=b.new_page(viewport={'width':w,'height':900},reduced_motion='reduce')
      pg.goto(f'http://localhost:{port}/#/'+r);pg.wait_for_timeout(1800);pg.add_style_tag(content='#demo-band{display:none}*{animation:none!important;transition:none!important}')
      pg.wait_for_timeout(300);f=f'/tmp/lc_{port}.png';pg.screenshot(path=f,full_page=True);pg.close();shots.append(np.asarray(Image.open(f).convert('RGB')).astype(int))
    a,c=shots;H=min(a.shape[0],c.shape[0]);top=150 if w>600 else 0
    d=(np.abs(a[top:H]-c[top:H]).max(2)>0)
    print(r,'diff %.3f%%'%(100*d.mean()),'h',a.shape[0],c.shape[0])
  b.close()

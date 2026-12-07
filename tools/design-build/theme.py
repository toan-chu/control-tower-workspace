"""Dark mode: rewrite light colour codes into CSS variables with the old colour as fallback.

  background: #fff   ->  background: var(--sf,#fff)
Light mode stays byte-for-byte the same colour (the variables are only defined under .th.dk).
The dark values are DARK below (same palette as the approved Dashboard dark mode).
Run on new or edited sources before building:
  python tools/design-build/theme.py tools/design-build/src/X.dc.html ui/Header.dc.html ...
It only touches colours it knows (BG/TX/LN tables) and decides background / text / border
from the CSS property or the JS key name. Already-converted colours are skipped.
"""
import re,sys
BG={'#fff':'sf','#ffffff':'sf','#f6f3fb':'bg','#f0eaf8':'tr','#efe6fb':'sel','#e7defa':'sel','#ede6f7':'sel','#efe9f7':'sel','#e2d6f3':'sel2',
 '#faf7fe':'sf2','#faf8fd':'sf2','#fbf9fe':'sf2','#ece6f4':'tr2','#ece6f5':'tr2','#ece9f1':'tr2','#e9e6f0':'tr2','#eef0fa':'tr2',
 '#fde2e2':'rbg','#fff6f6':'rbg','#fdecd8':'abg','#fff1e0':'abg','#fff6ee':'abg','#ffe9d6':'abg','#fffaf4':'abg','#dcf3e6':'gbg','#e6f0fd':'bbg','#e3ecfd':'bbg','#f3f8fe':'bbg','#4d148c':'fill','#e3f4ea':'gbg','#dcefe6':'gbg','#e8e1f2':'ln','#d8cdea':'ln2'}
TX={'#1d1430':'ink','#5d5470':'mut','#8a8296':'mut2','#9a92a6':'mut2','#4d148c':'br','#9b1c1c':'rtx','#7a1414':'rtx','#8a3b06':'atx','#a94308':'atx','#1d6b3c':'gtx','#1f5fbf':'btx','#1d3f8a':'btx','#8a4a0b':'atx'}
LN={'#ece6f4':'ln','#ece6f5':'ln','#f0eaf8':'ln','#e8e1f2':'ln','#d8cdea':'ln2','#cfc7dc':'ln2','#f3b4b4':'rln','#b79be0':'ln3'}
DARK={'sf':'#1f1830','bg':'#15101f','tr':'#2a2140','sel':'#2f2250','sel2':'#3a2a5c','sf2':'#241c36','tr2':'#2a2140','rbg':'#4a1d24','abg':'#4a2a12','gbg':'#173a2a','bbg':'#1a2a47','fill':'#6d2fd6',
 'ink':'#f3eefb','mut':'#b3a9c6','mut2':'#8f86a3','br':'#c9a6ff','rtx':'#ffb3b3','atx':'#ffc690','gtx':'#8fe0b0','btx':'#9cc3ff','ln':'#332a47','ln2':'#4a3e63','rln':'#7a3040','ln3':'#6b5a8f'}
HEX=re.compile(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])')
def v(name,lit): return 'var(--%s,%s)'%(name,lit)
def css_role(pre):
    # pre: text of the declaration before the color
    m=re.search(r'([a-z-]+)\s*:[^:;{}"]*$',pre)
    if not m: return None
    p=m.group(1)
    if p.startswith('background'): return 'bg'
    if p in('color','caret-color','accent-color','-webkit-text-fill-color'): return 'tx'
    if p.startswith('border') or p.startswith('outline') or p=='box-shadow' or p=='text-decoration-color': return 'ln'
    if p in('fill','stroke'): return 'tx'
    return None
def key_role(pre):
    # nearest "key:" in JS before the literal
    m=None
    for m in re.finditer(r'([A-Za-z_$][\w$]*)\s*:(?![:/])',pre[-160:]): pass
    if not m: return None
    k=m.group(1).lower()
    if re.search(r'ink|fg|color|txt|text|col$|dot$|stroke|fill(ink)?$',k) and not re.search(r'bg|back',k):
        if k in('fill',): return 'bg'
        return 'tx'
    if re.search(r'bg|back|track|band|pill|surface|tint|soft|panel|card|chipbg|av',k): return 'bg'
    if re.search(r'line|border|ring|edge',k): return 'ln'
    return None
def default_role(h):
    if h in('#fff','#ffffff') or h in BG and h not in TX: return 'bg'
    if h in TX: return 'tx'
    if h in LN: return 'ln'
    return None
def rewrite(s,mode):
    out=[];last=0;n=0
    for m in HEX.finditer(s):
        h=m.group(0).lower();a=m.start()
        if h not in BG and h not in TX and h not in LN: continue
        if s[max(0,a-4):a]=='var(' or s[max(0,a-12):a].endswith(',') and 'var(--' in s[max(0,a-24):a]: continue
        pre=s[max(0,a-220):a]
        # SVG attributes fill="#.." stroke="#.."
        ma=re.search(r'\b(fill|stroke|stop-color)="$',pre)
        role=None
        if ma: role='tx'
        else:
            # CSS context: inside a style string/attr or stylesheet
            seg=re.split(r'[;{}"\'`]|(?<!\w)(?:,\s*)(?=[a-z])',pre)[-1] if mode=='css' else None
            role=css_role(pre[pre.rfind(';')+1:] if mode=='css' else re.split(r'[;{}"`]',pre)[-1])
            if role is None and mode=='html':
                # inside JS? check quote string context
                q=pre.rfind("'")
                inner=pre[q+1:] if q>=0 else ''
                role=css_role(inner) if ':' in inner else None
                if role is None: role=key_role(pre)
            if role is None: role=default_role(h)
        if role=='tx' and mode=='html':
            qa=s.rfind('"',0,a);qb=s.find('"',a)
            blk=s[qa:qb] if qa>=0 and qb>0 and qb-qa<1500 else ''
            if re.search(r'background:\s*(#ed7d31|#1d6b3c|#d93a3a|#2e9e5b|#ffb27a)',blk,re.I): continue
        name=None
        if role=='bg': name=BG.get(h)
        elif role=='tx':
            if h in('#fff','#ffffff'): name=None
            else: name=TX.get(h)
        elif role=='ln': name=LN.get(h) or ('fill' if h=='#4d148c' else None)
        if not name: continue
        out.append(s[last:a]);out.append(v(name,m.group(0)));last=m.end();n+=1
    out.append(s[last:]);return ''.join(out),n
def vars_css():
    light={}
    for t in(BG,TX,LN):
        for k,n in t.items(): light.setdefault(n,k)
    light['sf']='#fff';light['fill']='#4d148c';light['br']='#4d148c'
    l=';'.join('--%s:%s'%(n,light[n]) for n in DARK)
    d=';'.join('--%s:%s'%(n,DARK[n]) for n in DARK)
    return '.th{%s}.th.dk{%s;color-scheme:dark}'%(l,d)
if __name__=='__main__':
    for p in sys.argv[1:]:
        s=open(p).read()
        if p.endswith('.css') or p.endswith('helmet.html'):
            # only inside <style>
            def f(m):
                r,n=rewrite(m.group(2),'css');f.n+=n;return m.group(1)+r+m.group(3)
            f.n=0
            s2=re.sub(r'(<style[^>]*>)(.*?)(</style>)',f,s,flags=re.S);n=f.n
        else:
            s2,n=rewrite(s,'html')
        open(p,'w').write(s2);print(p,n)

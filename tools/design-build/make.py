"""Build the page files of the Claude Design artifact from their sources.

Each file in src/ is a page with three placeholders that this script fills in:
  <!--HELMET-->  shared CSS (helmet.html)
  <!--LOADER-->  the loading screen
  /*@MIX*/       shared page logic (mix.js, with ex.js = presentation-mode texts)
  /*@DATA*/      shared sample data (data.js)

Usage (from the repo root):
  python tools/design-build/make.py            # build every page
  python tools/design-build/make.py DanhBa     # build some pages
  python tools/design-build/make.py --out ui   # write straight into ui/ (only after Ryan approved the artifact)

Output goes to tools/design-build/out/ by default (not committed). After each page is
written, a quick Node check creates the page logic in both languages and stops on errors.
"""
import os, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
LOADER = ('<div class="ldr" aria-hidden="true"><div class="ldr-in"><span class="ldr-logo">TRUST<span>ANA</span></span>'
          '<span class="ldr-bars"><i></i><i></i><i></i><i></i></span><span class="ldr-txt">{{loadTxt}}</span></div></div>')
CHECK = ("globalThis.localStorage={getItem:()=>null,setItem:()=>{}};"
         "globalThis.window={addEventListener(){},removeEventListener(){},dispatchEvent(){},devicePixelRatio:1};"
         "class DCLogic{constructor(p){this.props=p||{};this.state={}}setState(o){Object.assign(this.state,typeof o==='function'?o(this.state):o)}}\n")


def read(name):
    with open(os.path.join(HERE, name), encoding='utf-8') as f:
        return f.read()


def main(argv):
    out = os.path.join(HERE, 'out')
    if '--out' in argv:
        i = argv.index('--out'); out = os.path.join(ROOT, argv[i + 1]); argv = argv[:i] + argv[i + 2:]
    os.makedirs(out, exist_ok=True)
    names = argv or sorted(f[:-8] for f in os.listdir(os.path.join(HERE, 'src')) if f.endswith('.dc.html'))
    helmet = read('helmet.html')
    mix = read('mix.js').replace('/*@EX*/', read('ex.js').strip())
    data = read('data.js')
    failed = 0
    for n in names:
        s = read(os.path.join('src', n + '.dc.html'))
        s = s.replace('<!--HELMET-->', helmet).replace('<!--LOADER-->', LOADER).replace('/*@MIX*/', mix).replace('/*@DATA*/', data)
        with open(os.path.join(out, n + '.dc.html'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(s)
        m = re.search(r'<script type="text/x-dc" data-dc-script[^>]*>(.*?)</script>', s, re.S)
        js = CHECK + m.group(1) + "\nconst x=new Component({});x.renderVals();x.setState({lang:'en'});const v=x.renderVals();console.log('ok',Object.keys(v).length);"
        with tempfile.NamedTemporaryFile('w', suffix='.mjs', delete=False, encoding='utf-8') as t:
            t.write(js)
        r = subprocess.run(['node', t.name], capture_output=True, text=True); os.unlink(t.name)
        ok = r.returncode == 0 and r.stdout.startswith('ok')
        failed += not ok
        print(f"{n}: {'ok' if ok else 'ERROR'} {(r.stdout + r.stderr).strip()[:300]}")
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))

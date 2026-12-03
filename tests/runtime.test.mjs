import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from './e2e/node_modules/playwright/index.mjs';

const root=resolve(import.meta.dirname,'..');
const browser=await chromium.launch({channel:'chrome'});
after(()=>browser.close());

async function open(route='Main',width=1440,language='vi'){
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},reducedMotion:'reduce'});
  const errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.route('**/*',request=>{
    if(request.request().url().startsWith('http://localhost:8080/'))return request.continue();
    external.push(request.request().url());return request.abort();
  });
  await page.addInitScript(value=>localStorage.setItem('ct-lang',value),language);
  await page.goto(`http://localhost:8080/#/${route}`);
  await page.waitForFunction(name=>document.documentElement.dataset.ready===name,route);
  return{page,errors,external};
}

test('1. Every ui/ page file is a Claude Design file and data-props defaults skip $preview',async()=>{
  const files=(await readdir(resolve(root,'ui'))).filter(name=>name.endsWith('.dc.html'));
  assert.equal(files.length,24);
  for(const file of files){
    const source=await readFile(resolve(root,'ui',file),'utf8');
    assert.match(source,/<x-dc[\s>]/,file);assert.match(source,/data-dc-script/,file);
  }
  const {page}=await open();
  assert.equal(await page.locator('x-dc').count(),0);
  assert.equal(await page.locator('#app').getAttribute('data-page'),'Main');
  assert.equal(await page.evaluate(()=>location.hash),'#/dashboard');
  await page.close();
});

test('English addresses open the right page; old addresses are rewritten',async()=>{
  const {ROUTES}=await import('../runtime/routes.js');
  const {page,errors}=await open();
  for(const [slug,file] of Object.entries(ROUTES)){
    await page.goto(`http://localhost:8080/#/${slug}`);
    await page.waitForFunction(file=>document.documentElement.dataset.ready===file,file);
    assert.equal(await page.evaluate(()=>location.hash),`#/${slug}`);
  }
  await page.goto('http://localhost:8080/#/GopY');
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='GopY');
  assert.equal(await page.evaluate(()=>location.hash),'#/feedback');
  await page.goto('http://localhost:8080/#/khong-co');
  await page.waitForFunction(()=>location.hash==='#/dashboard'&&document.documentElement.dataset.ready==='Main');
  await page.locator('a[href="BangLo.dc.html"]').first().click();
  await page.waitForFunction(()=>location.hash==='#/shipments'&&document.documentElement.dataset.ready==='BangLo');
  assert.deepEqual(errors,[]);
  await page.close();
});

test('2. Page helmet is installed in head; no CDN or Graph request',async()=>{
  const {page,errors,external}=await open();
  assert.match(await page.locator('head #mockup-style').textContent(),/\.ldr\{/);
  assert.equal(await page.locator('#app h2').first().textContent(),'Tiến trình');
  assert.equal(external.length,0);
  assert.deepEqual(errors,[]);
  await page.close();
});

test('3. Typed and mixed interpolation',async()=>{
  const {page}=await open();
  const values=await page.evaluate(async()=>{
    const m=await import('/runtime/main.js');
    const s={a:{b:'NRT'},m:{title:'Lô'},w:40,c:'red',fn:()=>1};
    return[m.interpolate('{{a.b}}',s),m.interpolate('{{m.title}} {{a.b}}',s),m.interpolate('width: {{w}}px; color: {{c}}',s),m.interpolate('{{ true }}',s),m.interpolate('{{ false }}',s),m.interpolate('{{ 12 }}',s),typeof m.interpolate('{{fn}}',s)];
  });
  assert.deepEqual(values,['NRT','Lô NRT','width: 40px; color: red',true,false,12,'function']);
  await page.close();
});

test('4–6. DOM events, ref, boolean properties and controlled value',async()=>{
  const {page}=await open();
  const result=await page.evaluate(async()=>{
    const {nodeOf}=await import('/runtime/main.js');
    const {render}=await import('/vendor/preact.module.js');
    const host=document.createElement('div');document.body.append(host);
    const parse=markup=>new DOMParser().parseFromString(markup,'text/html').body.firstElementChild;
    const seen=[];let reference=null;
    const scope={fn:event=>seen.push([event.type,event.target===host.firstElementChild]),ref:element=>reference=element,yes:true,text:'abc'};
    render(nodeOf(parse('<input ref="{{ref}}" value="{{text}}" checked="{{yes}}" disabled="{{ false }}" onInput="{{fn}}" onChange="{{fn}}" onKeyDown="{{fn}}" onFocus="{{fn}}">'),scope),host);
    const input=host.firstElementChild;input.focus();input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));input.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'ArrowRight'}));
    const before={ref:reference===input,checked:input.checked,disabled:input.disabled,value:input.value,focused:document.activeElement===input};
    scope.text='abcd';render(nodeOf(parse('<input ref="{{ref}}" value="{{text}}" checked="{{yes}}" disabled="{{ false }}" onInput="{{fn}}">'),scope),host);
    const after={same:host.firstElementChild===input,focused:document.activeElement===input,value:input.value};
    render(null,host);host.remove();return{before,after,seen};
  });
  assert.deepEqual(result.before,{ref:true,checked:true,disabled:false,value:'abc',focused:true});
  assert.deepEqual(result.after,{same:true,focused:true,value:'abcd'});
  assert.ok(result.seen.some(([name,same])=>name==='input'&&same));
  assert.ok(result.seen.some(([name,same])=>name==='keydown'&&same));
  await page.close();
});

test('7. Nested sc-for and sc-if add no wrapper',async()=>{
  const {page}=await open();
  const result=await page.evaluate(async()=>{
    const {nodeOf}=await import('/runtime/main.js');const {render}=await import('/vendor/preact.module.js');
    const root=new DOMParser().parseFromString('<div><sc-for list="{{rows}}" as="r"><sc-for list="{{r.cells}}" as="c"><sc-if value="{{c.show}}"><b>{{r.name}}:{{c.text}}</b></sc-if></sc-for></sc-for></div>','text/html').body.firstElementChild;
    const host=document.createElement('div');document.body.append(host);render(nodeOf(root,{rows:[{name:'A',cells:[{text:'1',show:true},{text:'2',show:false}]},{name:'B',cells:[{text:'3',show:true}]}]}),host);
    const result={text:host.textContent,tags:[...host.querySelectorAll('*')].map(el=>el.localName)};render(null,host);host.remove();return result;
  });
  assert.deepEqual(result,{text:'A:1B:3',tags:['div','b','span','span','b','span','span']});
  await page.close();
});

test('8–9. Imports pass props, canvas ref mounts and updates without replacing the input',async()=>{
  const {page,errors}=await open();
  const canvas=page.locator('canvas');assert.equal(await canvas.count(),1);
  assert.equal(await canvas.evaluate(el=>el instanceof HTMLCanvasElement),true);
  const search=page.locator('header input').first();await search.fill('EXHANA');
  await page.locator('[aria-label="Lô sau"]').first().click();
  assert.equal(await search.inputValue(),'EXHANA');
  assert.equal(await search.evaluate(el=>document.activeElement===el),false);
  assert.match(await page.locator('canvas').getAttribute('aria-label'),/EXHANA26120015/);
  assert.deepEqual(errors,[]);
  await page.close();
});

test('10–12. Hash navigation, language events, presentation mode and route widths',async()=>{
  const {page,errors}=await open();
  await page.locator('header button[aria-pressed="false"]').filter({hasText:'EN'}).first().click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('ct-lang')),'en');
  assert.match(await page.locator('#app').innerText(),/Progress/);
  await page.locator('header button[title^="Presentation mode"]').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('ct-explain')),'1');
  assert.equal(await page.locator('.exon').count()>0,true);
  await page.locator('nav a[href="BangLo.dc.html"]').click();
  await page.waitForFunction(()=>location.hash==='#/shipments'&&document.documentElement.dataset.ready==='BangLo');
  assert.equal(await page.locator('nav span[style*="tabslide"]').count(),1);
  assert.deepEqual(errors,[]);
  await page.close();
  const phone=await open('Phone',390);
  assert.equal(await phone.page.evaluate(()=>document.documentElement.scrollWidth),390);
  assert.equal(await phone.page.locator('canvas').count(),1);
  await phone.page.close();
});

test('Negative control: a broken expression is detected',async()=>{
  const {page}=await open();
  const result=await page.evaluate(async()=>{
    const {interpolate}=await import('/runtime/main.js');
    return interpolate('{{ missing.path }}',{a:1});
  });
  assert.notEqual(result,'expected value');
  await page.close();
});

test('Dashboard laptop controls: shipment, keyboard, transport, map, filters, calculator',async()=>{
  const {page,errors}=await open();
  const sections=page.locator('main > section');
  const progress=sections.nth(0),moves=sections.nth(2),map=sections.nth(3),products=sections.nth(4),quick=sections.nth(6);
  await progress.locator('[aria-label="Lô sau"]').click();
  assert.match(await progress.innerText(),/2\/13/);
  const selected=progress.locator('[role="tab"][aria-selected="true"]');
  await selected.focus();await selected.press('ArrowRight');
  assert.match(await progress.innerText(),/3\/13/);
  await moves.locator('[role="tab"]').last().click();
  assert.equal(await moves.locator('[role="tab"]').last().getAttribute('aria-selected'),'true');
  const flat=map.locator('[role="group"]').first().locator('button').nth(1);
  await flat.click();assert.equal(await flat.getAttribute('aria-pressed'),'true');
  const canvas=map.locator('canvas');const before=await canvas.evaluate(el=>el.toDataURL());
  await canvas.hover({position:{x:300,y:220}});await page.mouse.down();await page.mouse.move(450,260,{steps:8});await page.mouse.up();
  await page.waitForTimeout(120);const after=await canvas.evaluate(el=>el.toDataURL());assert.notEqual(after,before);
  await map.locator('[role="group"][aria-label="Zoom"] button').first().click();
  const tone=map.locator(':scope > div').nth(1).locator('button[aria-pressed]').first();
  const oldTone=await tone.getAttribute('aria-pressed');await tone.click();assert.notEqual(await tone.getAttribute('aria-pressed'),oldTone);
  const status=products.locator('button[aria-pressed]').first();await status.click();assert.equal(await status.getAttribute('aria-pressed'),'true');
  const modes=quick.locator('[role="group"] button');assert.equal(await modes.count(),3);
  for(let i=0;i<3;i++){await modes.nth(i).click();assert.equal(await modes.nth(i).getAttribute('aria-pressed'),'true');}
  await quick.locator('button[title]').first().click();
  assert.notEqual(await quick.locator('input[type="number"]').first().inputValue(),'0');
  await page.locator('#feedq').fill('EXHANA26120004');assert.equal(await page.locator('#feedq').inputValue(),'EXHANA26120004');
  await page.locator('header button.hb').click();
  assert.deepEqual(errors,[]);
  await page.close();
});

test('Dashboard phone controls and local hash',async()=>{
  const {page,errors}=await open('Phone',390);
  const tabs=page.locator('main [role="tablist"] [role="tab"]');
  await tabs.nth(1).click();assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
  const flat=page.locator('[role="group"]').first().locator('button').nth(1);
  await flat.click();assert.equal(await flat.getAttribute('aria-pressed'),'true');
  await page.locator('header button[aria-label="Ngôn ngữ"], header button:has-text("EN")').first().click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('ct-lang')),'en');
  await page.locator('a[href="PBangLo.dc.html"]').first().click();
  await page.waitForFunction(()=>location.hash==='#/m/shipments');
  assert.deepEqual(errors,[]);
  await page.close();
});

test('Demo band resets only sample data and exports feedback locally',async()=>{
  const {page,errors,external}=await open();
  assert.equal(await page.locator('#demo-band strong').textContent(),'Bản test – dữ liệu giả');
  await page.evaluate(()=>localStorage.setItem('cw09:probe','{"note":"TEST"}'));
  const downloadPromise=page.waitForEvent('download');
  await page.locator('#export-demo').click();
  assert.equal((await downloadPromise).suggestedFilename(),'control-tower-gop-y.json');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#reset-demo').click();
  await page.waitForLoadState('load');
  assert.equal(await page.evaluate(()=>localStorage.getItem('cw09:probe')),null);
  assert.equal(external.length,0);assert.deepEqual(errors,[]);
  await page.close();
});

test('All 24 local mockups compile and mount without a page error',async()=>{
  const names=(await readdir(resolve(root,'ui'))).filter(name=>name.endsWith('.dc.html')).map(name=>name.slice(0,-8));
  const {page,errors,external}=await open();
  for(const name of names){
    await page.goto(`http://localhost:8080/#/${name}`);
    await page.waitForFunction(route=>document.documentElement.dataset.ready===route,name);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  await page.close();
});

test('Table loops keep every tbody row; old HTML parsing is the negative control',async()=>{
  const {page,errors}=await open('BangLo');
  assert.equal(await page.locator('table tbody > tr').count(),14);
  const proof=await page.evaluate(async()=>{
    const {prepareMarkup,nodeOf}=await import('/runtime/main.js');
    const {render}=await import('/vendor/preact.module.js');
    const source='<x-dc><table><tbody><sc-for list="{{rows}}" as="r"><tr><td>{{r}}</td></tr></sc-for></tbody></table></x-dc>';
    const raw=new DOMParser().parseFromString(source,'text/html');
    const oldRows=raw.querySelectorAll('tbody sc-for tr').length;
    const parsed=new DOMParser().parseFromString(prepareMarkup(source),'text/html');
    const host=document.createElement('div');document.body.append(host);
    render(nodeOf(parsed.querySelector('table'),{rows:['A','B']}),host);
    const output={oldRows,newRows:host.querySelectorAll('tbody > tr').length,text:host.textContent};
    render(null,host);host.remove();return output;
  });
  assert.deepEqual(proof,{oldRows:0,newRows:2,text:'AB'});
  await page.goto('http://localhost:8080/#/Report');
  await page.waitForFunction(()=>document.documentElement.dataset.ready==='Report');
  assert.equal(await page.locator('table tbody > tr').count(),14);
  assert.deepEqual(errors,[]);
  await page.close();
});

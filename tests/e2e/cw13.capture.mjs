import {chromium} from 'playwright';
import {readdir,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'../..');
const names=(await readdir(resolve(root,'tests/ref'))).filter(name=>name.endsWith('.html')&&!/^(Main_laptop|Phone_)/.test(name)).map(name=>name.slice(0,-5)).sort();
if(names.length!==17)throw new Error(`Expected 17 reference pages, found ${names.length}`);
await mkdir(resolve(root,'.local'),{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const masks={};

for(const name of names){
  const laptop=name.includes('_laptop_');
  const route=name.replace(/_laptop_vi$|_vi$/,'');
  const width=laptop?1440:390,height=laptop?900:name==='PChiTiet_vi'?1700:844;
  const options={viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'};
  const page=await browser.newPage(options);
  const errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.route('**/*',request=>{
    if(request.request().url().startsWith('http://localhost:8080/'))return request.continue();
    external.push(request.request().url());return request.abort();
  });
  await page.addInitScript(()=>localStorage.setItem('ct-lang','vi'));
  await page.goto(`http://localhost:8080/#/${route}`);
  await page.waitForFunction(value=>document.documentElement.dataset.ready===value,route);
  // The reference DOM has only the test font faces. Disable app faces so
  // Chromium cannot choose a different face with the same family/weight.
  await page.locator('link[href="runtime/fonts.css"]').evaluate(link=>link.disabled=true);
  await page.addStyleTag({path:resolve(root,'tests/ref/fonts-test.css')});
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(200);
  masks[name]=await page.evaluate(laptop=>{
    const elements=[...document.querySelectorAll('canvas')];
    if(laptop){const clock=document.querySelector('nav[aria-label] > div:last-child');if(clock)elements.push(clock);}
    for(const element of document.querySelectorAll('span,b,div')){
      if(element.children.length||!element.textContent)continue;
      if(/^(?:\d{1,2}:\d{2}|\d+\s*(?:phút|min|giờ|h|ngày|day)|hôm nay|today)$/i.test(element.textContent.trim()))elements.push(element);
    }
    return elements.map(element=>{const box=element.getBoundingClientRect();return{x:box.x,y:box.y+scrollY,w:box.width,h:box.height};});
  },laptop);
  const actual=resolve(root,'handoff/shots',`20261203_CW-13_${name}.png`);
  await page.screenshot({path:actual,fullPage:laptop,animations:'disabled',style:'#demo-band{display:none!important}'});
  const widthCheck=await page.evaluate(()=>document.documentElement.scrollWidth);
  console.log(`${name}: page errors ${errors.length}, external ${external.length}, width ${widthCheck}`);
  if(errors.length||external.length||widthCheck>width)throw new Error(JSON.stringify({name,errors,external,widthCheck}));
  await page.close();

  const replay=await browser.newPage(options);
  await replay.route('**/*',request=>request.request().url().startsWith('http://localhost:8080/')?request.continue():request.abort());
  await replay.goto(`http://localhost:8080/tests/ref/${name}.html`);
  await replay.addStyleTag({path:resolve(root,'tests/ref/fonts-test.css')});
  await replay.evaluate(()=>document.fonts.ready);
  await replay.screenshot({path:resolve(root,'.local',`cw13_ref_${name}.png`),fullPage:laptop,animations:'disabled'});
  await replay.close();
}
await writeFile(resolve(root,'.local/cw13_masks.json'),JSON.stringify(masks,null,2));
await browser.close();

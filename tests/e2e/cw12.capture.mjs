import {chromium} from 'playwright';
import {writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'../..');
const browser=await chromium.launch({channel:'chrome'});
const masks={};
const variants=[['Main','vi',1440,900],['Main','en',1440,900],['Phone','vi',390,844],['Phone','en',390,844]];
await mkdir(resolve(root,'.local'),{recursive:true});

for(const [route,language,width,height] of variants){
  const name=route==='Main'?`Main_laptop_${language}`:`Phone_${language}`;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
  const errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',request=>{
    if(request.request().url().startsWith('http://localhost:8080/'))return request.continue();
    external.push(request.request().url());return request.abort();
  });
  await page.addInitScript(value=>localStorage.setItem('ct-lang',value),language);
  await page.goto(`http://localhost:8080/#/${route}`);
  await page.waitForFunction(value=>document.documentElement.dataset.ready===value,route);
  await page.addStyleTag({path:resolve(root,'tests/ref/fonts-test.css')});
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(250);
  masks[name]=await page.evaluate(()=>{
    const elements=[...document.querySelectorAll('canvas')];
    const clock=document.querySelector('nav[aria-label] > div:last-child');
    if(clock)elements.push(clock);
    for(const element of document.querySelectorAll('span,b,div')){
      if(element.children.length||!element.textContent)continue;
      if(/^(?:\d{2}:\d{2}|\d+\s*(?:phút|min|giờ|h|ngày|day)|hôm nay|today)$/i.test(element.textContent.trim()))elements.push(element);
    }
    return elements.map(element=>{const box=element.getBoundingClientRect();return{x:box.x,y:box.y+scrollY,w:box.width,h:box.height};});
  });
  await page.screenshot({path:resolve(root,'handoff/shots',`20261203_CW-12_${name}_web.png`),fullPage:route==='Main',animations:'disabled'});
  await page.screenshot({path:resolve(root,'handoff/shots',`20261203_CW-12_${name}.png`),fullPage:route==='Main',animations:'disabled',style:'#demo-band{visibility:hidden!important}'});
  console.log(`${name}: errors=${errors.length}, external=${external.length}`);
  if(errors.length||external.length)throw new Error(JSON.stringify({errors,external}));
  await page.close();

  // Re-render Claude's saved DOM under the same Chrome to calibrate the PNG baseline.
  const replay=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
  await replay.route('**/*',request=>request.request().url().startsWith('http://localhost:8080/')?request.continue():request.abort());
  await replay.goto(`http://localhost:8080/tests/ref/${name}.html`);
  await replay.addStyleTag({path:resolve(root,'tests/ref/fonts-test.css')});
  await replay.evaluate(()=>document.fonts.ready);
  await replay.screenshot({path:resolve(root,'.local',`cw12_replay_${name}.png`),fullPage:route==='Main',animations:'disabled'});
  await replay.close();
}
await writeFile(resolve(root,'.local/cw12_masks.json'),JSON.stringify(masks,null,2));
await browser.close();

import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {readFile,mkdir} from 'node:fs/promises';
import {SLUGS} from '../../runtime/routes.js';

const root=resolve(import.meta.dirname,'../..');
await mkdir(resolve(root,'tests/output'),{recursive:true});
const browser=await chromium.launch({channel:'chrome'});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[],external=[],results=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
await page.route('**/*',request=>request.request().url().startsWith('http://localhost:8080/')?request.continue():(external.push(request.request().url()),request.abort()));
await page.addInitScript(()=>{localStorage.setItem('ct-lang','vi');localStorage.setItem('ct-explain','0');});
async function open(name){await page.goto(`http://localhost:8080/#/${SLUGS[name]||name}`);await page.waitForFunction(name=>document.documentElement.dataset.ready===name,name);}
async function route(name){await page.waitForFunction(([name,slug])=>location.hash===`#/${slug}`&&document.documentElement.dataset.ready===name,[name,SLUGS[name]||name]);}
async function check(name,fn){try{await fn();results.push(`${name}: ĐẠT`);}catch(error){results.push(`${name}: HỎNG — ${error.message}`);}}
async function snap(name){await page.screenshot({path:resolve(root,'tests/output',`click_${name}.png`),animations:'disabled'});}

await check('7 tab trên cùng và khối tím trượt',async()=>{
  await open('Main');
  for(const name of ['BangLo','FollowUp','DanhBa','Case','GopY','Report','Main']){
    await page.locator(`nav[aria-label="Các trang"] a[href="${name}.dc.html"]`).click();await route(name);
    const state=await page.locator('nav[aria-label="Các trang"] > div > span').first().getAttribute('style');
    assert.match(state,/translateX\(/);
    assert.equal(await page.locator(`nav[aria-label="Các trang"] a[href="${name}.dc.html"]`).getAttribute('aria-current'),'page');
  }
  await snap('tabs');
});
await check('VI/EN và ? giữ qua trang',async()=>{
  await open('Main');await page.locator('header button').filter({hasText:'EN'}).click();
  await page.locator('header button[aria-label^="Presentation mode"]').click();
  await page.locator('nav[aria-label="Pages"] a[href="BangLo.dc.html"]').click();await route('BangLo');
  assert.equal(await page.evaluate(()=>localStorage.getItem('ct-lang')),'en');
  assert.equal(await page.evaluate(()=>localStorage.getItem('ct-explain')),'1');
  assert.equal(await page.locator('header button[title^="Presentation mode"]').getAttribute('aria-pressed'),'true');
  await page.locator('header button').filter({hasText:'VI'}).click();
  await page.locator('header button[title^="Chế độ trình bày"]').click();
});
await check('Dashboard: 3 ô số mở Lô hàng có lọc',async()=>{
  for(let i=0;i<3;i++){
    await open('Main');
    await page.locator('section[data-ex*="Theo loại hình"] a[href="BangLo.dc.html"]').nth(i+1).click();
    await route('BangLo');
    const count=await page.locator('tbody tr').count();
    assert.ok(count<14,`tile ${i} did not filter table: ${count}`);
    if(i===0)assert.equal(await page.locator('section input[type="checkbox"]').isChecked(),true);
  }
});
await check('Lô hàng → Chi tiết lô',async()=>{
  await open('BangLo');await page.locator('a[href="ChiTietLo.dc.html"]').first().click();await route('ChiTietLo');
});
await check('Chi tiết: 5 tab, tick mốc, thêm mốc, đọc bài học',async()=>{
  await open('ChiTietLo');
  const tabs=page.locator('main [role="tablist"] [role="tab"]');assert.equal(await tabs.count(),5);
  const ack=page.getByRole('button',{name:'Đã đọc'}).first();if(await ack.count()){const n=await page.getByRole('button',{name:'Đã đọc'}).count();await ack.click();assert.equal(await page.getByRole('button',{name:'Đã đọc'}).count(),n-1);}
  const lessonAck=page.locator('section[data-ex*="Bài học"] button').filter({hasText:'Đã đọc'}).first();if(await lessonAck.count()){await lessonAck.click();assert.ok(await page.getByText('Ryan đã đọc').count());}
  for(let i=0;i<5;i++){await page.locator('main [role="tablist"] [role="tab"]').nth(i).click();assert.equal(await page.locator('main [role="tablist"] [role="tab"]').nth(i).getAttribute('aria-selected'),'true');}
  await page.locator('main [role="tablist"] [role="tab"]').nth(1).click();
  const box=page.locator('section input[type="checkbox"]:not([disabled])').first();const before=await box.isChecked();await box.click({force:true});assert.notEqual(await box.isChecked(),before);
  await page.locator('#nm').fill('TEST mốc riêng');await page.locator('button').filter({hasText:'+ Thêm mốc'}).click();
  assert.ok(await page.getByText('TEST mốc riêng').count());await snap('detail');
});
await check('Follow-up: kéo thả và Hoàn tác',async()=>{
  await open('FollowUp');assert.equal(await page.locator('article').first().evaluate(el=>el.draggable),false);
  const cards=page.locator('article[draggable="true"]');assert.ok(await cards.count());
  const job=(await cards.first().locator('a').first().textContent()).trim();
  const source=cards.first();
  // Preact removes event attributes from DOM; target the second board column.
  await page.evaluate(()=>{window.__dragEvents=[];for(const type of ['dragstart','dragover','drop','dragend'])document.addEventListener(type,e=>window.__dragEvents.push({type,target:e.target.tagName,txt:e.target.textContent?.slice(0,25)}),true);});
  const target=page.locator('section[data-ex]').filter({has:page.locator('article')}).nth(2);
  await source.scrollIntoViewIfNeeded();const from=await source.boundingBox(),to=await target.boundingBox();
  await page.mouse.move(from.x+from.width/2,from.y+25);await page.mouse.down();
  await page.mouse.move(from.x+from.width/2+10,from.y+35,{steps:5});
  await page.mouse.move(to.x+to.width/2,to.y+60,{steps:20});await page.mouse.up();
  assert.ok(await page.getByRole('button',{name:'Hoàn tác'}).count(),JSON.stringify(await page.evaluate(()=>window.__dragEvents)));await page.getByRole('button',{name:'Hoàn tác'}).click();
  assert.ok(await page.locator('article[draggable="true"]').filter({hasText:job}).count());await snap('followup');
});
await check('Danh bạ: đổi loại và 3 tab',async()=>{
  await open('DanhBa');const types=page.locator('main [role="tablist"]').first().locator('[role="tab"]');assert.ok(await types.count()>=2);await types.nth(1).click();
  await types.first().click();const tabs=page.locator('main [role="tablist"]').last().locator('[role="tab"]');assert.equal(await tabs.count(),3);for(let i=0;i<3;i++){await tabs.nth(i).click();assert.equal(await tabs.nth(i).getAttribute('aria-selected'),'true');}
});
await check('Case: thêm/bỏ thẻ, 3 tab, duyệt',async()=>{
  await open('Case');const tabs=page.locator('main [role="tablist"] [role="tab"]');assert.equal(await tabs.count(),3);
  await tabs.nth(1).click();const remove=page.locator('button[aria-label^="Bỏ thẻ"]');const n=await remove.count();assert.ok(n);await remove.first().click();assert.equal(await remove.count(),n-1);
  const dropdown=page.locator('.tabpane [role="combobox"]').first();if(await dropdown.count()){await dropdown.click();const options=page.locator('[role="option"]');if(await options.count()>1)await options.nth(1).click();}
  for(let i=0;i<3;i++)await tabs.nth(i).click();await tabs.nth(2).click();
  await page.getByRole('button',{name:'Duyệt thành bài học'}).click();assert.ok(await page.getByRole('status').count());await snap('case');
});
await check('Quản trị: 3 tab, Mẫu mốc lên/xuống/thêm/lưu',async()=>{
  await open('Report');const tabs=page.locator('main [role="tablist"] [role="tab"]');assert.equal(await tabs.count(),3);
  for(let i=0;i<3;i++)await tabs.nth(i).click();await tabs.nth(1).click();
  const rows=page.locator('#nms').locator('xpath=ancestor::section').locator('.row');const n=await rows.count();assert.ok(n>1);
  await rows.nth(1).getByRole('button',{name:'Lên'}).click();await rows.first().getByRole('button',{name:'Xuống'}).click();
  await page.locator('#nms').fill('TEST mốc quản trị');await page.locator('#nms').locator('xpath=ancestor::section').getByRole('button',{name:/Thêm/}).click();assert.equal(await page.locator('#nms').locator('xpath=ancestor::section').locator('.row').count(),n+1);
  await page.getByRole('button',{name:'Lưu mẫu'}).click();await snap('admin');
});
await check('Quản trị → Công thức → về đúng tab',async()=>{
  await open('Report');await page.locator('main [role="tablist"] [role="tab"]').nth(1).click();
  await page.locator('nav a[href="CongThuc.dc.html"]').click();await route('CongThuc');
  await page.locator('a[href="Report.dc.html"]').filter({hasText:'Mẫu mốc'}).click();await route('Report');
  assert.equal(await page.locator('main [role="tablist"] [role="tab"]').nth(1).getAttribute('aria-selected'),'true');
});
await check('Công thức: sửa ô và tính lại',async()=>{
  await open('CongThuc');const input=page.locator('input[aria-label^="B"]:not([readonly])').last();const label=await input.getAttribute('aria-label');const n=label.slice(1);const before=await page.locator(`button[aria-label="F${n}"]`).textContent();await input.fill('999');
  const after=await page.locator(`button[aria-label="F${n}"]`).textContent();assert.notEqual(after,before);await snap('formula');
});
await check('Yêu cầu mới: 6 bước cuộn đến phần',async()=>{
  await open('YeuCauMoi');const steps=page.locator('nav[aria-label="Các phần của yêu cầu"] button');assert.equal(await steps.count(),6);
  await steps.nth(4).click();assert.equal(await steps.nth(4).getAttribute('aria-current'),'step');
  const top=await page.locator('#yc-quote').evaluate(el=>el.getBoundingClientRect().top);assert.ok(top>=0&&top<500,`quote top ${top}`);
});
await check('WIN: kiểm số JOB',async()=>{
  await open('YeuCauMoi');await page.getByRole('button',{name:'Khách đồng ý · WIN'}).click();const dialog=page.getByRole('dialog');assert.ok(await dialog.count());
  await page.locator('#jobno').fill('SAI');assert.equal(await dialog.locator('button.btn.p').isDisabled(),true);
  await page.locator('#jobno').fill('EXHANA26120016');assert.equal(await dialog.locator('button.btn.p').isDisabled(),false);await snap('win');
});
await check('Tải file bằng nút và kéo thả',async()=>{
  await open('ChiTietLo');await page.locator('main [role="tablist"] [role="tab"]').nth(2).click();
  const fixture=resolve(root,'tests/fixtures/TEST-evidence.png');
  await page.locator('input[type="file"]').first().setInputFiles(fixture);
  assert.ok(await page.getByText('TEST-evidence.png').count());
  await page.locator('label:has(input[type="file"])').first().dispatchEvent('drop',{dataTransfer:await page.evaluateHandle(()=>{const d=new DataTransfer();d.items.add(new File(['TEST'],'TEST-drop.txt',{type:'text/plain'}));return d;})});
  assert.ok(await page.getByText('TEST-drop.txt').count());await snap('upload');
});
await check('Góp ý: lưu trên máy và Xuất góp ý có nội dung',async()=>{
  await open('GopY');await page.locator('#fb').fill('TEST team đề xuất rõ hạn giao');
  await page.getByRole('button',{name:'Gửi góp ý'}).last().click();
  await open('GopY');assert.ok(await page.getByText('TEST team đề xuất rõ hạn giao').count());
  const promise=page.waitForEvent('download');await page.locator('#export-demo').click();const download=await promise;
  const payload=JSON.parse(await readFile(await download.path(),'utf8'));
  assert.ok(payload.changes.feedback.some(row=>row[2]==='TEST team đề xuất rõ hạn giao'));
});
await check('Dải bản test: mọi trang, không che nội dung, hai nút hoạt động',async()=>{
  const routes=['Main','BangLo','ChiTietLo','YeuCauMoi','FollowUp','DanhBa','Case','GopY','Report','CongThuc','Phone','PBangLo','PChiTiet','PYeuCau','PFollowUp','PDanhBa','PCase','PReport','PCongThuc'];
  for(const name of routes){await page.setViewportSize({width:name.startsWith('P')&&name!=='Phone'?390:name==='Phone'?390:1440,height:name.startsWith('P')?844:900});await open(name);
    const state=await page.evaluate(()=>{const a=document.querySelector('#app').getBoundingClientRect(),b=document.querySelector('#demo-band'),br=b.getBoundingClientRect();return {ok:br.top>=a.bottom-1,text:b.querySelector('strong')?.textContent,overflow:document.documentElement.scrollWidth>innerWidth,buttons:[...b.querySelectorAll('button')].map(x=>x.getBoundingClientRect().height)};});
    assert.ok(state.ok,`${name} band covers app`);assert.equal(state.text,'Bản test – dữ liệu giả');assert.equal(state.overflow,false,`${name} overflow`);assert.ok(state.buttons.every(x=>x>=44),`${name} short button`);
  }
  await page.setViewportSize({width:1440,height:900});await open('Main');
  const promise=page.waitForEvent('download');await page.locator('#export-demo').click();const download=await promise;assert.match(download.suggestedFilename(),/gop-y/i);
  page.once('dialog',dialog=>dialog.accept());await page.locator('#reset-demo').click();await route('Main');
});
await check('Điện thoại: thanh dưới đi đủ trang',async()=>{
  await page.setViewportSize({width:390,height:844});await open('Phone');
  for(const name of ['PBangLo','PFollowUp','PDanhBa','PCase','PReport','Phone']){
    const link=page.locator(`a[href="${name}.dc.html"]`).last();await link.click();await route(name);
    assert.ok(await page.locator(`a[href="${name}.dc.html"]`).count());
  }
  await snap('phone-nav');
});
console.log(results.join('\n'));
console.log(`Console errors: ${errors.length}; external requests: ${external.length}`);
await browser.close();
if(results.some(x=>x.includes('HỎNG'))||errors.length||external.length)process.exitCode=1;

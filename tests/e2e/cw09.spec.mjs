import {test,expect} from '@playwright/test';
import {resolve} from 'node:path';

const shot=(name,route)=>resolve(import.meta.dirname,'../../handoff/shots/20261203_CW-09_v2_'+name+'_'+route+'.png');
async function ready(page,route){await page.goto('/#/'+route);await expect(page.locator(route==='dashboard'?'.dash-grid':'#page h1').first()).toBeAttached();await page.evaluate(()=>document.fonts.ready);}

test('CW-09 v2: bố cục bốn trang và dữ liệu giả',async({page})=>{
 const name=test.info().project.name,errors=[],forbidden=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/graph\.microsoft|sharepoint\.com|login\.microsoftonline/i.test(r.url()))forbidden.push(r.url());});
 const firstStart=performance.now();await ready(page,'dashboard');const first=Math.round(performance.now()-firstStart);
 const warmStart=performance.now();await page.reload();await expect(page.locator('.dash-grid')).toBeVisible();const warm=Math.round(performance.now()-warmStart);console.log('CW-09 v2 '+name+' first '+first+' ms, warm '+warm+' ms');
 for(const [route,label] of [['dashboard','dashboard'],['lots','lots'],['detail/EXHANA26120004','detail'],['request','request']]){
  await ready(page,route);
  expect(await page.evaluate(async()=>{await Promise.all([document.fonts.load('700 20px Quicksand'),document.fonts.load('600 14px Montserrat')]);return document.fonts.check('700 20px Quicksand')&&document.fonts.check('600 14px Montserrat');})).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth),route).toBeLessThanOrEqual(name==='phone'?390:1440);
  await page.screenshot({path:shot(name,label),fullPage:true,animations:'disabled',style:'.toast{visibility:hidden!important}'});
 }
 await page.goto('/#/dashboard');await expect(page.getByText('Bản test – dữ liệu giả')).toBeVisible();await expect(page.locator('.loader')).toHaveCount(0);
 await page.evaluate(()=>scrollTo(0,700));await expect.poll(()=>page.locator('.top-chrome').evaluate(el=>Math.round(el.getBoundingClientRect().top))).toBe(0);await page.evaluate(()=>scrollTo(0,0));
 if(name==='laptop')await page.locator('[data-dash="next"]').click();else await page.locator('[data-pick="1"]').first().click();
 await expect(page.locator('.focus-lot a').first()).toBeAttached();
 if(name==='laptop'){await page.locator('[data-dash="flat"]').click();await page.locator('[data-mode="truck"]').click();await expect(page.locator('.move-line')).toHaveCount(2);await page.locator('[data-status="ns"]').click();await expect(page.locator('.status-filters [data-status="ns"]')).toHaveAttribute('aria-pressed','true');}
 await page.goto('/#/lots');await expect(page.locator('[data-product="pet"]')).toBeVisible();await expect(page.locator('.lot-table')).toContainText('! Thiếu việc');
 if(name==='laptop'){await page.locator('.dd-trigger').first().click();await expect(page.locator('.dropdown.open')).toHaveCount(1);await page.locator('h1').click();await expect(page.locator('.dropdown.open')).toHaveCount(0);}
 await page.locator('[data-core="en"]:visible').first().click();await expect(page.getByText('Test build – sample data')).toBeVisible();
 await page.goto('/#/lots');await expect(page.locator('.lot-table')).toContainText('Processing');await expect(page.locator('.lot-table')).not.toContainText('>pr<');
 await ready(page,'detail/EXHANA26120004');await page.locator('[data-tab="miles"]').click();await expect(page.locator('.milestone-list')).toContainText('Submit export declaration');
 expect(errors).toEqual([]);expect(forbidden).toEqual([]);
});

test('CW-09 v2: mốc, bài học, cảnh báo, POD và WIN',async({page})=>{
 await ready(page,'detail/EXHANA26120004');const isPhone=test.info().project.name==='phone';
 expect(await page.locator('.detail-tabs [role=tab]').count()).toBe(isPhone?4:5);
 await expect(page.locator('.detail-alert')).toContainText('Tờ khai luồng đỏ');
 await page.locator('[data-detail="ack"]').click();await expect(page.locator('.detail-alert')).toHaveCount(0);
 await expect(page.locator('.detail-lessons .lesson')).toHaveCount(3);
 await expect(page.locator('.detail-lessons [data-detail^="read:"]')).toHaveCount(1);
 await page.locator('[data-detail="read:L-018"]').click();
 await page.locator('[data-tab="miles"]').click();await expect(page.locator('.milestone')).toHaveCount(14);
 await expect(page.locator('.milestones-card')).toContainText('5/14');
 await expect(page.locator('.milestone:has-text("Truyền tờ khai xuất")')).toContainText('L-018');
 await page.locator('[data-detail-check="template-5"]').click();
 await expect(page.locator('[data-detail-check="template-5"]')).not.toBeChecked();
 await page.locator('[data-evidence="template-5"]').setInputFiles(resolve(import.meta.dirname,'../fixtures/TEST-evidence.png'));
 await page.locator('[data-detail-check="template-5"]').check();await expect(page.locator('.milestones-card')).toContainText('6/14');
 page.once('dialog',d=>d.accept('Không cần'));await page.locator('[data-detail="skip:template-6"]').click();
 await page.locator('[data-detail="restore:template-6"]').click();
 await page.locator('#new-ms').fill('Mốc TEST');await page.locator('#new-due').fill('ETD − 2 h');await page.locator('[data-detail="add"]').click();await expect(page.locator('.milestone')).toHaveCount(15);
 await page.locator('[data-tab="docs"]').click();await expect(page.locator('[data-detail="deliver"]')).toBeDisabled();
 await page.locator('#pod-file').setInputFiles(resolve(import.meta.dirname,'../fixtures/TEST-evidence.png'));
 await expect(page.locator('[data-detail="deliver"]')).toBeEnabled();await page.locator('[data-detail="deliver"]').click();
 await page.locator('[data-tab="log"]').click();await expect(page.locator('.journal-card')).toContainText('Đã giao hàng');
 await ready(page,'request');if(isPhone){await page.locator('[data-request="mobile-next"]').click();await expect(page.locator('#request-form')).toHaveAttribute('data-phone-step','2');}
 await page.locator('[name="customer"]').fill('DEMO NORTHSTAR');await page.locator('[name="origin"]').fill('HAN');await page.locator('[name="destination"]').fill('SIN');await page.locator('[name="ready"]').fill('2026-12-03T10:00');await page.locator('[name="deadline"]').fill('2026-12-04T10:00');
 await page.locator('.paste-area summary').click();await page.locator('#package-paste').fill('5\t20\t20\t20\n8\t30\t20\t10');await page.locator('[data-request="apply-paste"]').click();await expect(page.locator('.package-row')).toHaveCount(3);
 if(isPhone)await page.locator('[data-request="mobile-next"]').click();
 await page.locator('[data-request="calculate"]').click();await expect(page.locator('.quote-option')).toHaveCount(3);
 if(isPhone)await page.screenshot({path:shot('phone','request_step3'),fullPage:true,animations:'disabled'});
 await page.context().grantPermissions(['clipboard-read','clipboard-write']);await page.locator('[data-request="copy"]').click();expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('Báo giá');
 await page.locator('[data-request="win"]').click();await expect(page.locator('.win-dialog')).toBeVisible();
 await page.locator('#job-input').fill('BAD');await expect(page.locator('#job-check')).toContainText('Sai định dạng');
 await page.locator('#job-input').fill('EXHANA26120016');await expect(page.locator('#job-check')).toContainText('Đúng định dạng');
 await expect(page.locator('.win-dialog')).toContainText('AOG › Jobs ›');
 await page.locator('[data-request="confirm-win"]').click();await expect(page.locator('.detail-head')).toContainText('EXHANA26120016');
 await page.reload();await expect(page.locator('.detail-head')).toContainText('EXHANA26120016');
});

test('CW-09 v2: không tràn ngang, vùng chạm và giảm chuyển động',async({page})=>{
 for(const lang of ['vi','en'])for(const route of ['dashboard','lots','detail/EXHANA26120004','request']){await ready(page,route);if(await page.evaluate(()=>document.documentElement.lang)!==lang)await page.locator('[data-core="'+lang+'"]:visible').first().click();const metrics=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth,short:[...document.querySelectorAll('#page button')].filter(x=>x.getClientRects().length&&getComputedStyle(x).visibility==='visible'&&x.getBoundingClientRect().height<44).map(x=>x.textContent.trim().slice(0,15))}));expect(metrics.scroll,lang+' '+route).toBeLessThanOrEqual(metrics.width);if(test.info().project.name==='phone')expect(metrics.short,lang+' '+route).toEqual([]);}
 await page.emulateMedia({reducedMotion:'reduce'});await ready(page,'dashboard');expect(await page.evaluate(()=>getComputedStyle(document.querySelector('.rise')).animationName)).toBe('none');
});

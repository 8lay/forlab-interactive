import {chromium} from 'playwright';
import {strict as assert} from 'node:assert';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const unit=fs.readFileSync('source/content/3400100/lecture-4-1.js','utf8');
for(const width of [1366,390,320,768,1024]){
 const page=await browser.newPage({viewport:{width,height:840}, reducedMotion:width===320?'reduce':'no-preference'});
 page.setDefaultTimeout(7500);
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await page.addInitScript(()=>{window.FORLAB_GATE=false;window.FORLAB_LECTURES_FROM='/fixture/';});
 await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.pathname==='/fixture/3400100/4.1')return route.fulfill({body:unit});
   if(url.pathname.endsWith('/pages/2'))return route.fulfill({json:{image:fs.readFileSync('subjects/3400100/art/s02.webp','base64')},headers:{'Access-Control-Allow-Origin':'http://localhost:8123','Access-Control-Allow-Credentials':'true'}});
   return url.hostname==='localhost'?route.continue():route.abort();
 });
 if(width===390 || width===1024) await page.addInitScript(()=>localStorage.setItem('forlab_theme',JSON.stringify({theme:'dark'})));
 await page.goto('http://localhost:8123/subjects/3400100/lecture-4-1/');
 await page.waitForSelector('.uj-intro');
 await page.evaluate(()=>document.fonts.ready);
 await page.waitForTimeout(1100);
 await page.screenshot({path:'preview/start-'+width+'.jpg'});
 const stats=await page.evaluate(()=>({
   layout:[innerWidth,document.body.scrollWidth],
   scenes:document.querySelectorAll('.uj-spread').length,
   omitted:window.LECTURE.scenes.filter((s,i)=>s.blocks.length!==document.querySelectorAll('#s'+(i+1)+' .uj-column>.block').length).length,
   overflow:[...document.querySelectorAll('.uj-column,.uj-actions,.uj-label,.uj-spread')].filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>[e.closest('section').id,e.className,e.scrollWidth,e.clientWidth]),
   heading:document.querySelector('.uj-title').innerText.slice(0,140)
 }));
 console.log(width,stats);
 assert.equal(stats.scenes,14);
 assert.equal(stats.omitted,0);
 if(width===1366 || width===390) {
   await page.locator('.uj-actions button').last().click();
   await page.waitForTimeout(900);
   await page.screenshot({path:'preview/tour-'+width+'.jpg'});
   await page.locator('.uj-actions button').last().click();
 }
 console.log("color",await page.locator('.uj-frame strong').first().evaluate(e=>getComputedStyle(e).color));
 await page.locator('.uj-frame').nth(1).click();
 await page.waitForTimeout(1600);
 assert.equal(await page.locator('#s2 .sc-slam').isVisible(),false);
 await page.screenshot({path:'preview/scene-'+width+'.jpg'});
 await page.locator('#s2 .sc-cap button').click();
 await page.locator('.uj-page img').waitFor({state:'visible'});
 await page.locator('.uj-book footer button').nth(1).click();
 assert(await page.locator('.uj-large').count());
 await page.keyboard.press('Escape');
 await page.locator('#s2 .uj-column').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
 await page.waitForTimeout(1000);
 await page.screenshot({path:'preview/read-'+width+'.jpg'});
 console.log('Reader',await page.locator('#s2 .uj-column').innerText().then(t=>t.slice(0,120)));
 await page.locator('.uj-now button').last().click();
 await page.waitForTimeout(1400);
 assert(await page.locator('#s2 .uj-practice').evaluate(e=>e.getBoundingClientRect().top<innerHeight));
 await page.screenshot({path:'preview/practice-'+width+'.jpg'});
 await page.locator('#s10 .uj-column').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
 await page.waitForTimeout(850);
 await page.screenshot({path:'preview/list-'+width+'.jpg'});
 await page.locator('#s10 .uj-practice').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
 await page.locator('#s10 .uj-practice button').last().click();
 await page.locator('#s14').evaluate(e=>e.scrollIntoView({behavior:'instant'}));
 await page.waitForTimeout(500);
 assert.ok(await page.locator('#s14 .uj-column').isVisible());
 await page.locator('.uj-now button').last().click();
 await page.waitForTimeout(1600);
 assert.ok(await page.locator('#quiz').evaluate(e=>e.getBoundingClientRect().top<innerHeight));
 assert.deepEqual(errors,[]);
 await page.close();
}
await browser.close();

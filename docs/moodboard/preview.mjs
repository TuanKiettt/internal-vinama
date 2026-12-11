import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage();
 for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844],['landscape',844,390]]){
  await page.setViewportSize({width,height});await page.goto('http://127.0.0.1:5173');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(900);
  await page.screenshot({path:`docs/moodboard/app-${name}.png`});
  console.log(name, await page.locator('.hero-copy').boundingBox());
 }
 await page.setViewportSize({width:1440,height:1050});await page.goto('file:///D:/FullStack/Work/VIANMA/docs/moodboard/index.html');await page.screenshot({path:'docs/moodboard/moodboard.png',fullPage:true});
} finally {await browser.close();}

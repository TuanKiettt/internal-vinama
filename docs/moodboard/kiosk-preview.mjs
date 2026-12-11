import {chromium} from '@playwright/test';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
 const page=await browser.newPage({viewport:{width:2160,height:3840},deviceScaleFactor:0.4});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:5173');await page.evaluate(()=>document.fonts.ready);
 await page.screenshot({path:'docs/moodboard/kiosk-welcome.png'});
 await page.getByRole('button',{name:/Bắt đầu trải nghiệm/}).click();
 await page.locator('[data-gender="Nữ"]').click();
 await page.screenshot({path:'docs/moodboard/kiosk-gender.png'});
 await page.locator('#gender-next').click();await page.locator('.three-card').first().waitFor();
 await page.screenshot({path:'docs/moodboard/kiosk-region.png'});
 await page.locator('#region-next').click();await page.locator('#photo-file').setInputFiles('public/assets/bac.png');
 await page.getByTestId('confirm-crop').click();await page.locator('#capture-next').click();
 await page.locator('.loading').waitFor();await page.screenshot({path:'docs/moodboard/kiosk-loading.png'});
} finally {await browser.close();}

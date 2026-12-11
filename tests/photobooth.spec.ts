import {test,expect,type Page} from '@playwright/test';
async function capturePage(page:Page){await page.goto('/');await page.getByRole('button',{name:/Bắt đầu trải nghiệm/}).click();await page.locator('[data-gender="Nữ"]').click();await page.locator('#gender-next').click();await expect(page.locator('.three-card')).toHaveCount(3);await page.locator('[data-region-tab="nam"]').click();await expect(page.locator('[data-region="nam"]')).toHaveAttribute('aria-pressed','true');await page.locator('#region-next').click();}
async function fits(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight)).toBe(true);const b=await page.locator('main').boundingBox();expect(b!.y+b!.height).toBeLessThanOrEqual(page.viewportSize()!.height);}
test('upload, crop, re-edit, export video',async({page})=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await capturePage(page);await page.locator('#photo-file').setInputFiles('public/assets/bac.png');await expect(page.getByTestId('confirm-crop')).toBeEnabled();await page.getByRole('button',{name:'Xoay 90°'}).click();await page.getByRole('button',{name:'Đặt lại',exact:true}).click();await page.getByRole('button',{name:'Phóng to ảnh'}).click();await page.getByTestId('confirm-crop').click();await expect(page.locator('.guest-photo')).toBeVisible();expect(await page.locator('.guest-photo').evaluate((e:HTMLImageElement)=>[e.naturalWidth,e.naturalHeight])).toEqual([1200,1600]);await page.getByRole('button',{name:'Chỉnh lại khung ảnh'}).click();await page.getByRole('button',{name:'Hủy chỉnh sửa'}).click();await page.locator('#capture-next').click();await expect(page.getByRole('link',{name:'Tải video'})).toBeVisible({timeout:20000});await expect(page.locator('.video-frame video')).toHaveJSProperty('readyState',4);await fits(page);expect(errors).toEqual([]);});
test('camera capture and crop on mobile',async({page})=>{await page.setViewportSize({width:390,height:844});await capturePage(page);await page.locator('#open-camera').click();await expect(page.locator('#take-photo')).toBeEnabled();await page.locator('#take-photo').click();await expect(page.getByTestId('confirm-crop')).toBeEnabled();await fits(page);await page.screenshot({path:'test-results/mobile-crop.png'});await page.getByTestId('confirm-crop').click();await expect(page.locator('.guest-photo')).toBeVisible();await fits(page);await page.screenshot({path:'test-results/mobile-capture.png'});});
test('reduced motion, viewport and keyboard carousel',async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});for(const size of [{width:1440,height:900},{width:375,height:667},{width:844,height:390}]){await page.setViewportSize(size);await page.goto('/');await fits(page);await page.getByRole('button',{name:/Bắt đầu trải nghiệm/}).click();await page.locator('[data-gender="Nam"]').click();await page.locator('#gender-next').click();await expect(page.locator('.three-card')).toHaveCount(3);await page.locator('[data-region="bac"]').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('[data-region="trung"]')).toHaveAttribute('aria-pressed','true');await fits(page);await page.screenshot({path:`test-results/region-${size.width}.png`});}});

for (const viewport of [{width:390,height:844},{width:2160,height:3840}]) {
 test(`camera source is portrait before editing at ${viewport.width}`,async({page})=>{
  await page.setViewportSize(viewport);
  await capturePage(page);
  await page.locator('#open-camera').click();
  await expect(page.locator('#take-photo')).toBeEnabled();
  await page.locator('#take-photo').click();
  await expect(page.getByTestId('confirm-crop')).toBeEnabled();
  const dimensions=await page.locator('img[alt="Ảnh để điều chỉnh khung"]').first().evaluate((img:HTMLImageElement)=>({width:img.naturalWidth,height:img.naturalHeight}));
  expect(dimensions.width).toBeGreaterThan(0);
  expect(dimensions.width/dimensions.height).toBe(.75);
  await page.screenshot({path:`test-results/camera-portrait-${viewport.width}.png`});
  await page.getByTestId('confirm-crop').click();
  await expect(page.locator('.guest-photo')).toBeVisible();
  expect(await page.locator('.guest-photo').evaluate((img:HTMLImageElement)=>[img.naturalWidth,img.naturalHeight])).toEqual([1200,1600]);
 });
}

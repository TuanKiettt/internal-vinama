import {test,expect,type Page} from '@playwright/test';
import { seedKioskSession } from './kiosk-session';
async function capturePage(page:Page){await page.emulateMedia({reducedMotion:'reduce'});await page.getByRole('button',{name:/Bắt đầu trải nghiệm/}).click();await page.locator('[data-gender="Nữ"]').click();await page.locator('#gender-next').click();await expect(page.locator('.three-card')).toHaveCount(3);await page.locator('[data-region-tab="nam"]').click();await expect(page.locator('[data-region="nam"]')).toHaveAttribute('aria-pressed','true');await page.locator('#region-next').click();}
async function fits(page:Page){expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight)).toBe(true);const b=await page.locator('main').boundingBox();expect(b!.y+b!.height).toBeLessThanOrEqual(page.viewportSize()!.height);}
test('sign in before Welcome and use demo media without calling InWonder', async ({ page }) => {
  const apiRequests: string[] = [];
  await page.route('**/auth/device/login', route => route.fulfill({
    json: { access_token: 'test-token', refresh_token: 'test-refresh', expires_in: 3600 },
  }));
  await page.route('**/inwonder/**', route => {
    apiRequests.push(route.request().url());
    return route.abort();
  });
  await page.addInitScript(() => {
    window.print = () => document.documentElement.setAttribute('data-print-requested', 'true');
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Đăng nhập InCloud' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Bắt đầu trải nghiệm/ })).toHaveCount(0);
  await page.getByLabel('Email kiosk').fill('kiosk@example.test');
  await page.getByLabel('Mật khẩu').fill('test-password');
  await page.getByRole('button', { name: 'Đăng nhập InCloud' }).click();
  await capturePage(page);
  await page.locator('#take-photo').click();
  await expect(page.locator('.guest-photo')).toBeVisible();
  await page.locator('#capture-next').click();

  const video = page.getByLabel('Video kết quả');
  const portrait = page.getByRole('img', { name: 'Ảnh nữ miền nam' });
  await expect(video).toHaveAttribute('src', '/assets/demo/nam-nu.mp4');
  await expect(portrait).toHaveAttribute('src', '/assets/demo/nam-nu.png');
  await expect.poll(() => video.evaluate((media: HTMLVideoElement) => media.readyState)).toBeGreaterThan(0);
  expect((await video.boundingBox())!.x).toBeLessThan((await portrait.boundingBox())!.x);
  await fits(page);
  await page.getByRole('button', { name: 'Tạo QR' }).click();
  const qr = page.getByRole('dialog', { name: 'Mã QR demo' });
  await expect(qr.getByRole('img')).toBeVisible();
  await qr.getByRole('button', { name: 'Đóng' }).click();
  await expect(qr).toBeHidden();

  await page.getByRole('button', { name: 'In ảnh' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-print-requested', 'true');
  await page.emulateMedia({ media: 'print' });
  await expect(video).toBeHidden();
  await expect(portrait).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.getByRole('button', { name: 'Chơi lại' }).click();
  await expect(page.getByRole('button', { name: /Bắt đầu trải nghiệm/ })).toBeVisible();
  expect(apiRequests).toEqual([]);
});
test('reduced motion, viewport and keyboard carousel',async({page})=>{await seedKioskSession(page);await page.emulateMedia({reducedMotion:'reduce'});for(const size of [{width:1440,height:900},{width:375,height:667},{width:844,height:390}]){await page.setViewportSize(size);await page.goto('/');await fits(page);await page.getByRole('button',{name:/Bắt đầu trải nghiệm/}).click();await page.locator('[data-gender="Nam"]').click();await page.locator('#gender-next').click();await expect(page.locator('.three-card')).toHaveCount(3);await page.locator('[data-region="bac"]').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('[data-region="trung"]')).toHaveAttribute('aria-pressed','true');await fits(page);await page.screenshot({path:`test-results/region-${size.width}.png`});}});

for (const viewport of [{ width: 390, height: 844 }, { width: 2160, height: 3840 }]) {
  test(`camera captures a 3:4 portrait at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await seedKioskSession(page);
    await page.goto('/');
    await capturePage(page);
    await page.locator('#take-photo').click();
    const portrait = page.locator('.guest-photo');
    await expect(portrait).toBeVisible();
    await expect.poll(() => portrait.evaluate((img: HTMLImageElement) =>
      img.naturalWidth / img.naturalHeight)).toBe(.75);
    await fits(page);
  });
}

test('outgoing and incoming 3D transitions run together at 2160 × 3840', async ({ page }) => {
  await page.setViewportSize({ width: 2160, height: 3840 });
  await seedKioskSession(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const start = page.getByRole('button', { name: /Bắt đầu trải nghiệm/ });
  const root = page.locator('html');
  const animations = () => page.evaluate(() =>
    document.getAnimations().flatMap(animation => animation instanceof CSSAnimation ? [animation.animationName] : []));
  await expect(start).toBeVisible();
  await expect(root).not.toHaveAttribute('data-page-direction', /.+/);

  await start.click();
  await expect(root).toHaveAttribute('data-page-direction', 'forward');
  await expect.poll(animations).toEqual(expect.arrayContaining(['kiosk-page-out', 'kiosk-page-in']));
  await expect(root).not.toHaveAttribute('data-page-direction', /.+/);

  await page.getByRole('button', { name: /Quay lại/ }).click();
  await expect(root).toHaveAttribute('data-page-direction', 'backward');
  await expect.poll(animations).toEqual(expect.arrayContaining(['kiosk-page-out', 'kiosk-page-in']));
  await expect(root).not.toHaveAttribute('data-page-direction', /.+/);

});

test('a skipped browser snapshot still uses the GSAP entrance', async ({ page }) => {
  await seedKioskSession(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = update => {
      const transition = start(update);
      void transition.updateCallbackDone.then(() => transition.skipTransition());
      return transition;
    };
  });
  await page.goto('/');
  const start = page.getByRole('button', { name: /Bắt đầu trải nghiệm/ });
  const surface = page.locator('main');
  await expect(start).toBeVisible();
  await expect(surface).toHaveCSS('transform', 'none');
  await surface.evaluate(element => {
    const main = element as HTMLElement;
    new MutationObserver(() => {
      if (main.style.transform.includes('rotateY')) main.dataset.gsapEntrance = 'played';
    }).observe(main, { attributes: true, attributeFilter: ['style'] });
  });
  await start.click();
  await expect(page.getByRole('heading', { name: /chọn giới tính/i })).toBeVisible();
  await expect(surface).toHaveAttribute('data-gsap-entrance', 'played');
  await expect(surface).toHaveCSS('transform', 'none');
});

test('the default URL animates page transitions on a device that prefers reduced motion', async ({ page }) => {
  await seedKioskSession(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const root = page.locator('html');
  await expect(page.getByRole('button', { name: /Bắt đầu trải nghiệm/ })).toBeVisible();
  await expect(root).not.toHaveAttribute('data-page-direction', /.+/);
  await page.getByRole('button', { name: /Bắt đầu trải nghiệm/ }).click();
  await expect.poll(() => page.evaluate(() =>
    document.getAnimations().flatMap(animation => animation instanceof CSSAnimation ? [animation.animationName] : []),
  )).toEqual(expect.arrayContaining(['kiosk-page-out', 'kiosk-page-in']));
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
});

test('the male region carousel uses the three demo photos and slides on swipe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedKioskSession(page);
  await page.goto('/');
  await page.getByRole('button', { name: /Bắt đầu trải nghiệm/ }).click();
  await page.locator('[data-gender="Nam"]').click();
  await page.locator('#gender-next').click();

  for (const region of ['bac', 'trung', 'nam']) {
    const image = page.locator(`.three-card[data-region="${region}"] > img`);
    await expect(image).toHaveAttribute('src', `/assets/demo/${region}-nam.png`);
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }

  const stage = page.getByTestId('three-stage');
  await stage.evaluate(element => {
    const host = element as HTMLElement;
    const incoming = host.querySelector('[data-region="trung"]')!.parentElement!;
    const rearCard = host.querySelector('[data-region="nam"]')!.parentElement!;
    const transforms = new Set<string>();
    const observer = new MutationObserver(() => {
      transforms.add(incoming.style.transform);
      if (transforms.size > 4) host.dataset.slideFrames = 'multiple';
      if (rearCard.style.opacity === '0') host.dataset.rearCardHidden = 'true';
    });
    for (const card of [incoming, rearCard]) observer.observe(card, { attributes: true, attributeFilter: ['style'] });
  });

  const box = (await stage.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.72, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.27, y, { steps: 8 });
  await page.mouse.up();
  await expect(stage.locator('[data-region="trung"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(stage).toHaveAttribute('data-slide-frames', 'multiple');
  await expect(stage).toHaveAttribute('data-rear-card-hidden', 'true');
  await expect(stage.locator('[data-region="nam"]').locator('..')).toHaveCSS('opacity', '1');

  await page.getByRole('button', { name: /Quay lại/ }).click();
  await page.locator('[data-gender="Nữ"]').click();
  await page.locator('#gender-next').click();
  await expect(page.locator('.three-card > svg')).toHaveCount(3);
});

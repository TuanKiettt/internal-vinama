import { test, expect, type Page } from '@playwright/test';

async function controlsAboveImage(page: Page, controls: string, image: string) {
  const imageBox = await page.locator(image).boundingBox();
  expect(imageBox).not.toBeNull();
  for (const control of await page.locator(controls).all()) {
    await expect(control).toBeVisible();
    const box = await control.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(72);
    expect(box!.y + box!.height).toBeLessThanOrEqual(imageBox!.y + 1);
    expect(box!.y + box!.height).toBeLessThan(page.viewportSize()!.height / 2);
  }
}

for (const size of [{ width: 2160, height: 3840 }, { width: 1080, height: 1920 }]) {
  test(`portrait kiosk controls stay above artwork at ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await controlsAboveImage(page, '.hero .primary', '.hero-art');
    await page.getByRole('button', { name: /Bắt đầu trải nghiệm/ }).click();
    await page.locator('[data-gender="Nữ"]').click();
    const next = await page.locator('#gender-next').boundingBox();
    expect(next!.y + next!.height).toBeLessThan(size.height / 2);
    await page.locator('#gender-next').click();
    await expect(page.locator('.three-card')).toHaveCount(3);
    await controlsAboveImage(page, '.carousel-navigation button, #region-next', '.three-stage');
    await page.locator('[data-region-tab="nam"]').click();
    await expect(page.locator('[data-region="nam"]')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#region-next').click();
    await expect(page.locator('#take-photo')).toBeEnabled();
    await controlsAboveImage(page, '#take-photo, #capture-next', '.capture-preview');
    await page.locator('#take-photo').click();
    await expect(page.locator('.guest-photo')).toBeVisible();
    await controlsAboveImage(page, '#open-camera, #capture-next', '.capture-preview');
    const portrait = await page.locator('.capture-preview').boundingBox();
    expect(portrait!.height).toBeGreaterThan(size.height * .3);
    await page.screenshot({ path: `test-results/kiosk-capture-${size.width}.png` });
    await page.locator('#capture-next').click();
    const resultPortrait = page.getByRole('img', { name: 'Ảnh nữ miền nam' });
    await expect(resultPortrait).toBeInViewport({ ratio: 1 });
    const portraitTop = (await resultPortrait.boundingBox())!.y;
    const title = page.getByRole('heading', { name: 'Dấu ấn miền Nam' });
    await expect(title).toBeInViewport({ ratio: 1 });
    const back = (await page.getByRole('button', { name: /Quay lại/ }).boundingBox())!;
    expect(titleBox.y - back.y - back.height).toBeLessThan(size.height * .05);
    const media = (await page.locator('.result-media-grid').boundingBox())!;
    expect(media.width).toBeGreaterThan(size.width * .9);
    const qr = page.getByRole('img', { name: /Mã QR demo/ });
    await expect(qr).toBeInViewport({ ratio: 1 });
    const qrBox = (await qr.boundingBox())!;
    const intro = page.getByText('Phát video hoặc in ảnh để lưu kỷ niệm.');
    const introBox = (await intro.boundingBox())!;
    const introGap = qrBox.y - introBox.y - introBox.height;
    expect(introGap).toBeGreaterThan(0);
    expect(introGap).toBeLessThan(size.height * .025);
    const qrCaption = (await page.getByText('Mã QR demo', { exact: true }).boundingBox())!;
    for (const name of ['In ảnh', 'Chơi lại']) {
      const button = page.getByRole('button', { name, exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      const box = (await button.boundingBox())!;
      const qrToButtonGap = box.y - qrCaption.y - qrCaption.height;
      expect(qrToButtonGap).toBeGreaterThanOrEqual(0);
      expect(qrToButtonGap).toBeLessThan(size.height * .025);
      expect(box.y + box.height).toBeLessThan(portraitTop);
    }
    if (size.width === 1080) {
      await page.screenshot({ path: 'test-results/kiosk-result-demo.png' });
    }
  });
}

for (const size of [{ width: 1080, height: 1920 }, { width: 2160, height: 3840 }, { width: 390, height: 844 }]) {
  test(`kiosk login fits the viewport at ${size.width} × ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('http://127.0.0.1:5174/');
    const email = page.getByLabel('Email kiosk');
    const password = page.getByLabel('Mật khẩu', { exact: true });
    const submit = page.getByRole('button', { name: 'Đăng nhập InCloud' });
    for (const control of [email, password, submit]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(size.width >= 900 ? 80 : 44);
    }
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click();
    await expect(password).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Ẩn mật khẩu' }).click();
    await expect(password).toHaveAttribute('type', 'password');
    if (size.width === 1080) {
      await page.screenshot({ path: 'test-results/login-lg.png', scale: 'css' });
    }
  });
}

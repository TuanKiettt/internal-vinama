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
    await controlsAboveImage(page, '#open-camera, #upload-photo, #capture-next', '.capture-preview');
    await page.locator('#photo-file').setInputFiles('public/assets/bac.png');
    await expect(page.getByTestId('confirm-crop')).toBeEnabled();
    await controlsAboveImage(page, '.crop-toolbar button, .crop-actions button', '.crop-workspace');
    const workspace = await page.locator('.crop-workspace').boundingBox();
    expect(workspace!.width / workspace!.height).toBeCloseTo(.75, 2);
    async function imageFillsWorkspace() {
      const container = await page.locator('.cropper-container').boundingBox();
      const canvas = await page.locator('.cropper-canvas').boundingBox();
      expect(canvas!.x).toBeLessThanOrEqual(container!.x + 2);
      expect(canvas!.y).toBeLessThanOrEqual(container!.y + 2);
      expect(canvas!.x + canvas!.width).toBeGreaterThanOrEqual(container!.x + container!.width - 2);
      expect(canvas!.y + canvas!.height).toBeGreaterThanOrEqual(container!.y + container!.height - 2);
    }
    await imageFillsWorkspace();
    await page.getByRole('button', { name: 'Thu nhỏ ảnh' }).click();
    await imageFillsWorkspace();
    await page.getByRole('button', { name: 'Xoay 90°' }).click();
    await imageFillsWorkspace();
    await page.getByRole('button', { name: 'Đặt lại', exact: true }).click();
    await imageFillsWorkspace();
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(size.height);
    await page.screenshot({ path: `test-results/kiosk-crop-${size.width}.png` });
    await page.getByTestId('confirm-crop').click();
    await expect(page.locator('.guest-photo')).toBeVisible();
    await controlsAboveImage(page, '#open-camera, #upload-photo, #capture-next', '.capture-preview');
    const portrait = await page.locator('.capture-preview').boundingBox();
    expect(portrait!.height).toBeGreaterThan(size.height * .3);
    await page.screenshot({ path: `test-results/kiosk-capture-${size.width}.png` });
    await page.locator('#capture-next').click();
    await expect(page.getByRole('link', { name: 'Tải video' })).toBeVisible({ timeout: 20000 });
    await controlsAboveImage(page, '.result-actions a, .result-actions button', '.video-frame');
    const video = await page.locator('.video-frame').boundingBox();
    expect(video!.height).toBeGreaterThan(size.height * .3);
    expect(video!.y + video!.height).toBeLessThan(size.height);
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(size.height);
    await page.screenshot({ path: `test-results/kiosk-result-${size.width}.png` });
  });
}

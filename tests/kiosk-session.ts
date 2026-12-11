import type { Page } from '@playwright/test';

export async function seedKioskSession(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('van-xuan-incloud-session', JSON.stringify({
      access_token: 'test-token',
      refresh_token: 'test-refresh',
      expiresAt: Date.now() + 3_600_000,
    }));
  });
}

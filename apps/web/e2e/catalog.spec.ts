import { expect, test } from '@playwright/test';

test('home and product page show product cards', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Maranatha', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Produk Terbaru' })).toBeVisible();
  await expect(page.locator('a[href^="/products/"]').first()).toBeVisible();

  await page.getByRole('link', { name: 'Produk', exact: true }).click();

  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('heading', { name: 'Semua Produk' })).toBeVisible();
  await expect(page.locator('a[href^="/products/"]').first()).toBeVisible();
});

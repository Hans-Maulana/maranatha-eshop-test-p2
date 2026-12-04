import { expect, test } from '@playwright/test';

const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin123';

test('cart, checkout, and admin approval complete the order flow', async ({ page }) => {
  test.setTimeout(60_000);

  await page.goto('/products');
  const productCard = page.locator('a[href^="/products/"]').first();
  await expect(productCard).toBeVisible();
  const productName = (await productCard.locator('h3').innerText()).trim();

  await productCard.click();
  await expect(page.getByRole('heading', { name: productName })).toBeVisible();
  await page.getByRole('button', { name: 'Tambah ke Cart' }).click();

  const cartBadge = page.getByTestId('cart-badge');
  await expect(cartBadge).toHaveText('1');

  await page.reload();
  await expect(cartBadge).toHaveText('1');

  await page.getByRole('link', { name: /Cart/ }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText(productName, { exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'Lanjut ke Checkout' }).click();
  await expect(page).toHaveURL(/\/checkout$/);

  await page.getByLabel('Nama').fill('Budi E2E');
  await page.getByLabel('Email').fill('budi-e2e@example.com');
  await page.getByLabel('Telepon').fill('081234567890');
  await page.getByLabel('Alamat Pengiriman').fill('Jl. Pengujian E2E No. 10, Bandung');
  await page.getByRole('button', { name: 'Buat Pesanan' }).click();

  await expect(page).toHaveURL(/\/order\/ORD-[A-Z0-9]+$/);
  await expect(page.getByText('Menunggu Pembayaran', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Instruksi Pembayaran' })).toBeVisible();

  const orderPath = new URL(page.url()).pathname;
  const orderCode = decodeURIComponent(orderPath.split('/').pop()!);

  await page.goto('/admin');
  await page.getByLabel('Password Admin').fill(adminPassword);
  await page.getByRole('button', { name: 'Masuk' }).click();

  await expect(page.getByRole('heading', { name: 'Admin — Pesanan Pending' })).toBeVisible();
  const orderCard = page.locator('div.p-4').filter({ hasText: orderCode });
  await expect(orderCard).toBeVisible();
  await orderCard.getByRole('button', { name: 'Approve' }).click();
  await expect(orderCard).toHaveCount(0);

  await page.goto(orderPath);
  await expect(page.getByText('Sudah Dibayar', { exact: true })).toBeVisible();
  await expect(page.getByText(/Pembayaran diterima/)).toBeVisible();
});

import { expect, test } from '@playwright/test';

test('member can register, log in, and log out', async ({ page }) => {
  const memberName = 'Anggota E2E';
  const email = `member-${crypto.randomUUID()}@example.com`;
  const password = 'rahasia123';

  await page.goto('/register');
  await page.getByLabel('Nama').fill(memberName);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/Password/).fill(password);
  await page.getByRole('button', { name: 'Daftar' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(memberName, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();

  await page.getByRole('link', { name: 'Login' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText(memberName, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();
});

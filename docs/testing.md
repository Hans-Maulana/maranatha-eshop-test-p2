# Panduan Pengujian

Dokumen ini menjelaskan struktur, cara menjalankan, cara menambah, dan cara
memecahkan masalah pengujian pada proyek Maranatha.

## Ringkasan

- **Unit** — `bun:test` di `apps/api/tests/unit/`; tidak membutuhkan database atau jaringan.
- **Integration** — `bun:test` di `apps/api/tests/`; membutuhkan MySQL test pada port `3308`.
- **E2E** — Playwright di `apps/web/e2e/`; membutuhkan MySQL dev, API, web, dan Chromium.

Saat ini suite berisi 78 test API dan 3 skenario E2E Playwright.

## Peta Test

### Unit Test

- `tests/unit/order-code.test.ts`
  - Menguji format kode `ORD-` dan pengecualian karakter ambigu.
  - Tidak membutuhkan database atau jaringan.
- `tests/unit/auth.test.ts`
  - Menguji token admin, pencocokan password, dan perbedaan panjang input.
  - Tidak membutuhkan database atau jaringan.
- `tests/unit/member-session.test.ts`
  - Menguji token member dan pembacaan cookie.
  - Tidak membutuhkan database atau jaringan.
- `tests/unit/s3.test.ts`
  - Menguji whitelist content type, key object, dan public URL.
  - Membutuhkan signing lokal, tanpa jaringan.
- `tests/unit/env.test.ts`
  - Menguji pemetaan environment, nilai default, dan variabel wajib.
  - Tidak membutuhkan database atau jaringan.
- `tests/unit/shared-order-schema.test.ts`
  - Menguji validasi order dan stripping harga dari client.
  - Tidak membutuhkan database atau jaringan.

### Integration Test

Test integration memakai `buildApp({ pool, env })`, lalu memanggil endpoint
langsung melalui `app.request()`. HTTP tidak melewati jaringan.

- `tests/admin-auth.test.ts`
  - Menguji login/logout admin, cookie, dan proteksi endpoint.
  - Membutuhkan MySQL.
- `tests/member-auth.test.ts`
  - Menguji register, login, profil, dan logout member.
  - Membutuhkan MySQL.
- `tests/products.test.ts`
  - Menguji daftar/detail produk aktif dan produk yang tidak ditemukan.
  - Membutuhkan MySQL.
- `tests/admin-products.test.ts`
  - Menguji CRUD produk, update publik, arsip, dan presigned upload.
  - Membutuhkan MySQL.
- `tests/admin-orders.test.ts`
  - Menguji approve/cancel, stok, transisi status, dan ISO timestamp.
  - Membutuhkan MySQL.
- `tests/orders.test.ts`
  - Menguji checkout, member/guest, stok, validasi, retry kode, dan tanggal.
  - Membutuhkan MySQL.
- `tests/db.test.ts`
  - Menguji seed idempotent, jumlah produk, password demo, dan unique code.
  - Membutuhkan MySQL.

### E2E Test

- `e2e/catalog.spec.ts`
  - Menguji home dan halaman produk dalam menampilkan kartu.
  - Membutuhkan browser, API, web, dan MySQL.
- `e2e/member-auth.spec.ts`
  - Menguji register, logout, login, dan logout member.
  - Membutuhkan browser, API, web, dan MySQL.
- `e2e/order-flow.spec.ts`
  - Menguji cart, reload, checkout, order pending, approve admin, dan status paid.
  - Membutuhkan browser, API, web, dan MySQL.

## Menjalankan Test

### Persiapan

```bash
docker compose up -d mysql mysql-test
cp .env.example .env
bun install
```

Untuk pertama kali menjalankan E2E, pasang Chromium:

```bash
cd apps/web
bunx playwright install chromium
```

### Unit dan Integration API

Jalankan dari `apps/api` agar migrasi menemukan folder `./drizzle`:

```bash
cd apps/api

# Seluruh unit dan integration test
bun test

# Hanya unit test
bun test tests/unit

# Satu file
bun test tests/orders.test.ts

# Test dengan nama tertentu
bun test --test-name-pattern "order code"
```

`tests/setup.ts` menjalankan migrasi dan seed sebelum test, lalu menyediakan
`resetToSeed()` untuk mengembalikan tabel ke kondisi awal.

### E2E Playwright

```bash
cd apps/web

# Menjalankan seluruh E2E
bun run test:e2e

# Hanya satu file
bunx playwright test e2e/order-flow.spec.ts

# Hanya melihat daftar test
bunx playwright test --list
```

Playwright otomatis menjalankan API dan web melalui `webServer` pada
`playwright.config.ts` jika keduanya belum aktif. Database dev dan `.env` harus
sudah siap.

### Typecheck

```bash
bun run typecheck
```

Perintah tersebut menjalankan TypeScript API dan `svelte-check`. Konfigurasi web
juga mencakup `playwright.config.ts` serta folder `e2e`.

## Environment

- `DATABASE_URL` — database MySQL dev untuk API dan E2E.
- `DATABASE_URL_TEST` — nilai dokumentasi database test; test API saat ini memakai DSN tetap di `tests/setup.ts`.
- `API_INTERNAL_URL` — alamat API yang dipakai SSR web dan Playwright.
- `ADMIN_PASSWORD` — password login admin pada E2E.
- `ADMIN_SESSION_SECRET` — secret token session admin.
- `BANK_*` — instruksi transfer pada halaman order.
- `S3_*` — konfigurasi upload; `S3_ENDPOINT` opsional untuk MinIO.

MySQL test menggunakan DSN:

```text
mysql://root:root@localhost:3308/maranatha_test
```

## Menulis Test Baru

### Unit Test

- Letakkan file di `apps/api/tests/unit/` dengan nama `*.test.ts`.
- Impor modul yang diuji secara langsung.
- Jangan mengimpor `src/index.ts` karena file tersebut membutuhkan environment startup.
- Jangan membuka koneksi database atau jaringan.
- Untuk fungsi acak, uji format dan properti hasilnya, bukan satu nilai tertentu.

### Integration Test

Gunakan pola yang sudah ada:

```ts
const app = buildApp({ pool, env });
const response = await app.request("/api/products");

expect(response.status).toBe(200);
expect(await response.json()).toEqual(expect.objectContaining({ items: expect.any(Array) }));
```

Aturan penting:

- Panggil `setupTestDb()` pada `beforeAll` dan `teardownTestDb()` pada `afterAll`.
- Panggil `resetToSeed()` sebelum skenario yang bergantung pada jumlah data.
- Assert status HTTP dan body `{ error: "CODE" }` secara persis.
- Gunakan `queryRows<T>()` untuk query baca bertipe.
- Forge cookie melalui `adminToken()` atau `memberToken()` tanpa login ulang.

Contoh cookie admin:

```ts
const cookie = `${ADMIN_COOKIE}=${adminToken(env.adminSessionSecret)}`;
```

### E2E Test

- Letakkan file di `apps/web/e2e/` dengan nama `*.spec.ts`.
- Utamakan selector `getByRole()`, `getByLabel()`, dan `getByTestId()`.
- Uji perilaku pengguna, bukan state internal Svelte.
- Gunakan data akun unik untuk register, misalnya UUID pada email.
- Jalankan dengan satu worker karena skenario berbagi database dev.

## Konvensi

- **Unit** — `apps/api/tests/unit/`, dengan pola nama `<modul>.test.ts`.
- **Integration** — `apps/api/tests/`, dengan pola nama `<fitur>.test.ts`.
- **E2E** — `apps/web/e2e/`, dengan pola nama `<alur>.spec.ts`.

## Kontrak Error

API mengembalikan bentuk utama `{ "error": "CODE" }`.

- `VALIDATION` — status `400`; body atau parameter tidak valid.
- `UNAUTHORIZED` — status `401`; cookie tidak ada atau tidak valid.
- `WRONG_PASSWORD` — status `401`; password admin salah.
- `WRONG_CREDENTIALS` — status `401`; email/password member salah.
- `NOT_FOUND` — status `404`; produk atau order tidak ditemukan.
- `EMAIL_TAKEN` — status `409`; email member sudah terdaftar.
- `PRODUCT_UNAVAILABLE` — status `400`; produk tidak ada atau tidak aktif.
- `OUT_OF_STOCK` — status `409`; stok tidak mencukupi.
- `INVALID_STATE` — status `409`; transisi status order tidak valid.
- `INVALID_CONTENT_TYPE` — status `400`; upload bukan JPEG, PNG, atau WebP.

`OUT_OF_STOCK` saat membuat order juga menyertakan stok yang tersedia:

```json
{
  "error": "OUT_OF_STOCK",
  "items": [{ "productId": 1, "available": 3 }]
}
```

## CI

Workflow `.github/workflows/ci.yml` berjalan pada push ke `main` dan setiap pull
request:

- Job `api`: typecheck, unit test, dan integration test dengan MySQL port `3308`.
- Job `web`: `svelte-check`, termasuk file Playwright.
- Job `e2e`: migrasi, seed, Chromium, dan semua skenario Playwright.

Saat E2E gagal, GitHub Actions mengunggah:

- `apps/web/playwright-report/`
- `apps/web/test-results/`

## Pemecahan Masalah

### `ER_ACCESS_DENIED_ERROR`

Pastikan container test aktif dan masih memakai kredensial root/root:

```bash
docker compose ps
docker compose up -d --wait mysql-test
```

### Migrasi Tidak Ditemukan

Jalankan test dari `apps/api`. Migrator memakai path relatif `./drizzle`, yang
berada di `apps/api/drizzle`.

### Port `3308` Bentrok

Periksa proses atau container yang memakai port tersebut:

```bash
docker compose ps
lsof -iTCP:3308 -sTCP:LISTEN
```

Hentikan proses lain atau gunakan container MySQL test yang sudah disediakan
oleh `docker-compose.yml`.

### E2E Tidak Menemukan Browser

```bash
cd apps/web
bunx playwright install chromium
```

### E2E Gagal atau Flaky

- Pastikan `mysql` aktif dan sudah di-seed.
- Pastikan `.env` tersedia.
- Lihat `apps/web/test-results/` untuk trace dan screenshot.
- Ulangi satu skenario saja untuk mempersempit masalah.
- Jangan menjalankan beberapa worker pada database dev yang sama.

### Test Integration Saling Mengganggu

Test yang mengubah stok, status order, atau jumlah member harus memanggil
`resetToSeed()` sebelum menyiapkan data. Jangan mengandalkan urutan test file.

## Checklist Sebelum Push

```bash
cd apps/api && bun test
cd ../web && bun run test:e2e
cd ../.. && bun run typecheck
git diff --check
```

Pastikan semuanya lulus dan artefak `playwright-report/` atau `test-results/`
tidak ikut di-commit.

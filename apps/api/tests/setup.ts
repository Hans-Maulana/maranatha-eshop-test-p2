import type { Pool } from "mysql2/promise";
import { createPool } from "mysql2/promise";
import { runMigrations } from "../src/db/migrate";
import { seed } from "../src/seed";

export const TEST_URL = "mysql://root:root@localhost:3308/maranatha_test";

let pool: Pool;

export async function setupTestDb() {
  process.env.DATABASE_URL = TEST_URL;
  await runMigrations();
  await seed();
  pool = createPool({ uri: TEST_URL, allowPublicKeyRetrieval: true });
}

export function getTestPool(): Pool {
  if (!pool) throw new Error("setupTestDb not called");
  return pool;
}

export async function queryRows<Row>(sql: string, values: unknown[] = []): Promise<Row[]> {
  const [rows] = await pool.query(sql, values);
  return rows as Row[];
}

/** Reset semua tabel ke kondisi seed; return id member demo. */
export async function resetToSeed(): Promise<number> {
  await pool.query("DELETE FROM order_items");
  await pool.query("DELETE FROM orders");
  await pool.query("DELETE FROM products");
  await pool.query("DELETE FROM members");
  await seed();
  const [row] = await queryRows<{ id: number }>(
    "SELECT id FROM members WHERE email = 'demo@maranatha.dev'"
  );
  return row!.id;
}

export async function teardownTestDb() {
  if (pool) await pool.end();
}

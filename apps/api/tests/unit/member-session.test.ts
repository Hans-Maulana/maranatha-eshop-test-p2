import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import type { Env } from "../../src/env";
import {
  MEMBER_COOKIE,
  memberIdFromCookie,
  memberToken,
} from "../../src/lib/member-session";

const env: Env = {
  adminPassword: "admin123",
  adminSessionSecret: "test-secret",
  shippingFlatFee: 15000,
  bankName: "BCA",
  bankAccountNumber: "1234567890",
  bankAccountHolder: "PT Test",
  s3Bucket: "maranatha",
  s3Region: "us-east-1",
  s3PublicBaseUrl: "http://localhost:9000/maranatha",
  awsAccessKeyId: "test",
  awsSecretAccessKey: "test",
};

async function resolveMemberId(cookie?: string): Promise<number | null> {
  const app = new Hono();
  app.get("/", (c) => c.json({ memberId: memberIdFromCookie(c, env) }));

  const headers = cookie ? { cookie } : undefined;
  const response = await app.request("/", { headers });
  const body = (await response.json()) as { memberId: number | null };

  return body.memberId;
}

describe("memberToken", () => {
  test("returns the same token for the same secret and member id", () => {
    const secret = env.adminSessionSecret;
    const firstToken = memberToken(secret, 42);
    const secondToken = memberToken(secret, 42);

    expect(secondToken).toBe(firstToken);
  });

  test("returns different tokens for different member ids", () => {
    const secret = env.adminSessionSecret;
    const firstToken = memberToken(secret, 42);
    const secondToken = memberToken(secret, 43);

    expect(secondToken).not.toBe(firstToken);
  });
});

describe("memberIdFromCookie", () => {
  test("returns the member id from a valid cookie", async () => {
    const token = memberToken(env.adminSessionSecret, 42);
    const cookie = `${MEMBER_COOKIE}=${token}`;

    const memberId = await resolveMemberId(cookie);

    expect(memberId).toBe(42);
  });

  test("returns null when the member cookie is missing", async () => {
    const memberId = await resolveMemberId();

    expect(memberId).toBeNull();
  });

  test("returns null for an invalid member cookie", async () => {
    const cookie = `${MEMBER_COOKIE}=invalid-token`;
    const memberId = await resolveMemberId(cookie);

    expect(memberId).toBeNull();
  });
});

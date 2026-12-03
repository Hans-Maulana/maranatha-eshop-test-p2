import { describe, expect, test } from "bun:test";
import { adminPasswordMatches, adminToken } from "../../src/lib/auth";

describe("adminToken", () => {
  test("returns the same token for the same secret", () => {
    const secret = "test-secret";
    const firstToken = adminToken(secret);
    const secondToken = adminToken(secret);

    expect(secondToken).toBe(firstToken);
  });

  test("returns a different token for a different secret", () => {
    const firstToken = adminToken("test-secret");
    const secondToken = adminToken("other-secret");

    expect(secondToken).not.toBe(firstToken);
  });
});

describe("adminPasswordMatches", () => {
  test("accepts the expected password", () => {
    const expectedPassword = "admin123";
    const inputPassword = "admin123";

    expect(adminPasswordMatches(inputPassword, expectedPassword)).toBe(true);
  });

  test("rejects an incorrect password with the same length", () => {
    const expectedPassword = "admin123";
    const inputPassword = "admin124";

    expect(adminPasswordMatches(inputPassword, expectedPassword)).toBe(false);
  });

  test("rejects passwords with different lengths without throwing", () => {
    const expectedPassword = "a-much-longer-password";
    const inputPassword = "short";

    expect(() => adminPasswordMatches(inputPassword, expectedPassword)).not.toThrow();
    expect(adminPasswordMatches(inputPassword, expectedPassword)).toBe(false);
  });
});

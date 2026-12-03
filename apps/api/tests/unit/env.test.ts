import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { envFromProcess } from "../../src/env";

const ENV_KEYS = [
  "ADMIN_PASSWORD",
  "ADMIN_SESSION_SECRET",
  "SHIPPING_FLAT_FEE",
  "BANK_NAME",
  "BANK_ACCOUNT_NUMBER",
  "BANK_ACCOUNT_HOLDER",
  "S3_BUCKET",
  "S3_REGION",
  "S3_ENDPOINT",
  "S3_PUBLIC_BASE_URL",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
] as const;

const REQUIRED_ENV_KEYS = [
  "ADMIN_PASSWORD",
  "ADMIN_SESSION_SECRET",
  "BANK_NAME",
  "BANK_ACCOUNT_NUMBER",
  "BANK_ACCOUNT_HOLDER",
  "S3_BUCKET",
  "S3_PUBLIC_BASE_URL",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
] as const;

const originalEnv = new Map(ENV_KEYS.map((key) => [key, process.env[key]]));

function setValidEnv() {
  process.env.ADMIN_PASSWORD = "admin123";
  process.env.ADMIN_SESSION_SECRET = "test-secret";
  process.env.SHIPPING_FLAT_FEE = "17500";
  process.env.BANK_NAME = "BCA";
  process.env.BANK_ACCOUNT_NUMBER = "1234567890";
  process.env.BANK_ACCOUNT_HOLDER = "PT Test";
  process.env.S3_BUCKET = "maranatha";
  process.env.S3_REGION = "ap-southeast-1";
  process.env.S3_ENDPOINT = "http://localhost:9000";
  process.env.S3_PUBLIC_BASE_URL = "http://localhost:9000/maranatha";
  process.env.S3_ACCESS_KEY_ID = "access-key";
  process.env.S3_SECRET_ACCESS_KEY = "secret-key";
}

function clearAppEnv() {
  for (const key of ENV_KEYS) {
    delete process.env[key];
  }
}

function restoreOriginalEnv() {
  for (const key of ENV_KEYS) {
    const originalValue = originalEnv.get(key);

    if (originalValue === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = originalValue;
    }
  }
}

describe("envFromProcess", () => {
  beforeEach(clearAppEnv);
  afterEach(restoreOriginalEnv);

  test("maps a complete environment to an Env object", () => {
    setValidEnv();

    const env = envFromProcess();

    expect(env).toEqual({
      adminPassword: "admin123",
      adminSessionSecret: "test-secret",
      shippingFlatFee: 17500,
      bankName: "BCA",
      bankAccountNumber: "1234567890",
      bankAccountHolder: "PT Test",
      s3Bucket: "maranatha",
      s3Region: "ap-southeast-1",
      s3Endpoint: "http://localhost:9000",
      s3PublicBaseUrl: "http://localhost:9000/maranatha",
      awsAccessKeyId: "access-key",
      awsSecretAccessKey: "secret-key",
    });
  });

  test("applies optional defaults when those values are absent", () => {
    setValidEnv();
    delete process.env.SHIPPING_FLAT_FEE;
    delete process.env.S3_REGION;
    delete process.env.S3_ENDPOINT;

    const env = envFromProcess();

    expect(env.shippingFlatFee).toBe(0);
    expect(env.s3Region).toBe("us-east-1");
    expect(env.s3Endpoint).toBeUndefined();
  });

  for (const key of REQUIRED_ENV_KEYS) {
    test(`throws when ${key} is missing`, () => {
      setValidEnv();
      delete process.env[key];

      expect(envFromProcess).toThrow(`env ${key} is required`);
    });
  }
});

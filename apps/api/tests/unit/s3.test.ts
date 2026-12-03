import { describe, expect, test } from "bun:test";
import type { Env } from "../../src/env";
import { createS3Presigner } from "../../src/lib/s3";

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

const PRODUCT_KEY_PATTERN = /^products\/[0-9a-f-]{36}-kaos\.png$/;

describe("createS3Presigner", () => {
  test("rejects content types outside the image whitelist", async () => {
    const presigner = createS3Presigner(env);
    const invalidContentTypes = ["image/gif", "application/pdf", "image/svg+xml"];

    for (const contentType of invalidContentTypes) {
      await expect(
        presigner.createPresignedUpload({ filename: "document.pdf", contentType })
      ).rejects.toThrow("INVALID_CONTENT_TYPE");
    }
  });

  test("creates the expected key and public URL for an allowed image", async () => {
    const presigner = createS3Presigner(env);
    const result = await presigner.createPresignedUpload({
      filename: "kaos.png",
      contentType: "image/png",
    });
    const key = result.fields.key;

    expect(key).toBeString();
    expect(key).toMatch(PRODUCT_KEY_PATTERN);
    expect(result.publicUrl).toBe(`${env.s3PublicBaseUrl}/${key}`);
  });
});

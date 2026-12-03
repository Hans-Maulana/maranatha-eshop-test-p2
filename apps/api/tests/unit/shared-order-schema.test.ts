import { describe, expect, test } from "bun:test";
import { createOrderSchema } from "shared";

const validOrderInput = {
  customerName: "Budi Santoso",
  customerEmail: "budi@example.com",
  customerPhone: "081234567890",
  shippingAddress: "Jl. Melati No. 10, Bandung",
  items: [{ productId: 1, qty: 1 }],
};

describe("createOrderSchema", () => {
  test("accepts a valid order", () => {
    const result = createOrderSchema.safeParse(validOrderInput);

    expect(result.success).toBe(true);
  });

  test("rejects an invalid email", () => {
    const result = createOrderSchema.safeParse({
      ...validOrderInput,
      customerEmail: "bukan-email",
    });

    expect(result.success).toBe(false);
  });

  test("rejects quantity above 99", () => {
    const result = createOrderSchema.safeParse({
      ...validOrderInput,
      items: [{ productId: 1, qty: 100 }],
    });

    expect(result.success).toBe(false);
  });

  test("rejects an address shorter than 10 characters", () => {
    const result = createOrderSchema.safeParse({
      ...validOrderInput,
      shippingAddress: "pendek",
    });

    expect(result.success).toBe(false);
  });

  test("strips price fields supplied by the client", () => {
    const parsedInput = createOrderSchema.parse({
      ...validOrderInput,
      total: 1,
      subtotal: 1,
      items: [{ productId: 1, qty: 2, unitPrice: 1, lineTotal: 2 }],
    });

    expect(parsedInput).toEqual({
      ...validOrderInput,
      items: [{ productId: 1, qty: 2 }],
    });
    expect(parsedInput).not.toHaveProperty("total");
    expect(parsedInput).not.toHaveProperty("subtotal");
    expect(parsedInput.items[0]).not.toHaveProperty("unitPrice");
    expect(parsedInput.items[0]).not.toHaveProperty("lineTotal");
  });
});

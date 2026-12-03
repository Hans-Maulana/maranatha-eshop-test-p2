import { describe, expect, test } from "bun:test";
import { generateOrderCode } from "../../src/lib/order-code";

describe("generateOrderCode", () => {
    test("returns a code with the expected format", () => {
        for (let i = 0; i < 100; i += 1) {
            const code = generateOrderCode();

            expect(code).toMatch(/^ORD-[A-HJ-NP-Z2-9]{8}$/);
            expect(code).toHaveLength(12);
        }
    });

    test("never uses ambiguous characters I, O, 0, or 1", () => {
        for (let i = 0; i < 1_000; i += 1) {
            const code = generateOrderCode();
            const suffix = code.slice("ORD-".length);

            expect(suffix).not.toMatch(/[IO01]/);
        }
    });
});
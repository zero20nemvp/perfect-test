import { test, expect, describe } from "bun:test";
import { CryptoIdGenerator } from "../../src/adapters/crypto_id_generator.ts";

describe("CryptoIdGenerator (contract)", () => {
  test("newId returns a non-empty string", () => {
    const id = new CryptoIdGenerator().newId();
    expect(typeof id).toBe("string");
    expect(id.length).toBeGreaterThan(0);
  });

  test("two ids are not equal", () => {
    const gen = new CryptoIdGenerator();
    expect(gen.newId()).not.toBe(gen.newId());
  });
});

import { test, expect, describe } from "bun:test";
import { SystemClock } from "../../src/adapters/system_clock.ts";

describe("SystemClock (contract)", () => {
  test("now() returns a Date close to the current wall clock", () => {
    const before = Date.now();
    const got = new SystemClock().now();
    const after = Date.now();
    expect(got).toBeInstanceOf(Date);
    expect(got.getTime()).toBeGreaterThanOrEqual(before);
    expect(got.getTime()).toBeLessThanOrEqual(after);
  });

  test("two successive calls do not return identical references", () => {
    const c = new SystemClock();
    expect(c.now()).not.toBe(c.now());
  });
});

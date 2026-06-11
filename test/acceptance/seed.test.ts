import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { makeCli, type CliHarness } from "./_cli.ts";

let cli: CliHarness;

beforeEach(async () => {
  cli = await makeCli();
});
afterEach(async () => {
  await cli.close();
});

describe("the seed CLI command", () => {
  test("populates the catalog so list returns books", async () => {
    expect(await cli.countBooks()).toBe(0);
    const seed = await cli.run("seed");
    expect(seed.exitCode).toBe(0);
    expect(seed.stdout.toLowerCase()).toMatch(/seeded\s+\d+\s+book/i);
    expect(await cli.countBooks()).toBeGreaterThan(0);

    const list = await cli.run("list");
    expect(list.exitCode).toBe(0);
    expect(list.stdout.length).toBeGreaterThan(0);
  });

  test("is idempotent — running it twice does not duplicate books", async () => {
    await cli.run("seed");
    const after1 = await cli.countBooks();
    await cli.run("seed");
    const after2 = await cli.countBooks();
    expect(after2).toBe(after1);
  });
});

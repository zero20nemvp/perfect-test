import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { makeCli, type CliHarness } from "./_cli.ts";

let cli: CliHarness;

beforeEach(async () => {
  cli = await makeCli();
  await cli.seedBooks([
    {
      id: "b1",
      title: "Refactoring",
      author: "Martin Fowler",
      priceCents: 4999,
      stock: 3,
    },
    {
      id: "b2",
      title: "Domain-Driven Design",
      author: "Eric Evans",
      priceCents: 5999,
      stock: 2,
    },
  ]);
});
afterEach(async () => {
  await cli.close();
});

describe("buying a book end-to-end", () => {
  test("list shows every seeded book with title, author, price, stock", async () => {
    const { stdout, exitCode } = await cli.run("list");
    expect(exitCode).toBe(0);
    expect(stdout).toContain("Refactoring");
    expect(stdout).toContain("Martin Fowler");
    expect(stdout).toContain("Domain-Driven Design");
    expect(stdout).toContain("Eric Evans");
    expect(stdout).toContain("49.99");
    expect(stdout).toContain("59.99");
  });

  test("add → cart shows the line and total", async () => {
    const add = await cli.run("add", "b1", "2");
    expect(add.exitCode).toBe(0);
    const cart = await cli.run("cart");
    expect(cart.exitCode).toBe(0);
    expect(cart.stdout).toContain("Refactoring");
    expect(cart.stdout).toContain("2");
    expect(cart.stdout).toContain("99.98");
  });

  test("checkout decrements stock, creates an order, and clears the cart", async () => {
    await cli.run("add", "b1", "2");
    await cli.run("add", "b2", "1");
    const checkout = await cli.run("checkout");
    expect(checkout.exitCode).toBe(0);
    expect(checkout.stdout).toMatch(/Order\s+\S+\s+placed/i);
    expect(checkout.stdout).toContain("159.97");

    expect(await cli.bookStock("b1")).toBe(1);
    expect(await cli.bookStock("b2")).toBe(1);
    expect(await cli.countOrders()).toBe(1);

    const cartAfter = await cli.run("cart");
    expect(cartAfter.stdout.toLowerCase()).toContain("empty");
  });

  test("checkout fails cleanly when the cart is empty", async () => {
    const checkout = await cli.run("checkout");
    expect(checkout.exitCode).not.toBe(0);
    expect(checkout.stderr.toLowerCase()).toMatch(/empty/);
  });

  test("add fails cleanly for an unknown book", async () => {
    const result = await cli.run("add", "ghost", "1");
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr.toLowerCase()).toContain("unknown book");
  });

  test("unknown command prints usage and exits non-zero", async () => {
    const result = await cli.run("frobnicate");
    expect(result.exitCode).not.toBe(0);
    expect(result.stderr.toLowerCase()).toContain("usage");
  });
});

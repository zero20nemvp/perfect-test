import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { freshDb, type TestDb } from "./_fixtures.ts";
import { PrismaCartRepository } from "../../src/adapters/prisma_cart_repository.ts";
import { PrismaContext } from "../../src/adapters/prisma_context.ts";

let db: TestDb;
let repo: PrismaCartRepository;

beforeEach(async () => {
  db = await freshDb();
  repo = new PrismaCartRepository(new PrismaContext(db.prisma));
  await db.prisma.book.createMany({
    data: [
      { id: "b1", title: "T1", author: "A1", priceCents: 1000, stock: 5 },
      { id: "b2", title: "T2", author: "A2", priceCents: 250, stock: 5 },
    ],
  });
});
afterEach(async () => {
  await db.close();
});

describe("PrismaCartRepository (contract)", () => {
  test("load returns an empty cart for an unknown id", async () => {
    const cart = await repo.load("missing");
    expect(cart).toEqual({ id: "missing", items: [] });
  });

  test("save persists items so load returns them", async () => {
    await repo.save({
      id: "c1",
      items: [
        { bookId: "b1", qty: 2 },
        { bookId: "b2", qty: 1 },
      ],
    });
    const loaded = await repo.load("c1");
    expect(loaded.id).toBe("c1");
    expect(loaded.items.sort((a, b) => a.bookId.localeCompare(b.bookId))).toEqual([
      { bookId: "b1", qty: 2 },
      { bookId: "b2", qty: 1 },
    ]);
  });

  test("save replaces previous items (upsert semantics)", async () => {
    await repo.save({ id: "c1", items: [{ bookId: "b1", qty: 1 }] });
    await repo.save({ id: "c1", items: [{ bookId: "b2", qty: 3 }] });
    const loaded = await repo.load("c1");
    expect(loaded.items).toEqual([{ bookId: "b2", qty: 3 }]);
  });

  test("clear removes the cart and its items", async () => {
    await repo.save({ id: "c1", items: [{ bookId: "b1", qty: 1 }] });
    await repo.clear("c1");
    const loaded = await repo.load("c1");
    expect(loaded.items).toEqual([]);
  });
});

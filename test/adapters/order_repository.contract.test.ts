import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { freshDb, type TestDb } from "./_fixtures.ts";
import { PrismaOrderRepository } from "../../src/adapters/prisma_order_repository.ts";
import { PrismaContext } from "../../src/adapters/prisma_context.ts";
import type { OrderDto } from "../../src/domain/dtos.ts";

let db: TestDb;
let repo: PrismaOrderRepository;

const createdAt = new Date("2026-06-11T12:00:00Z");

beforeEach(async () => {
  db = await freshDb();
  repo = new PrismaOrderRepository(new PrismaContext(db.prisma));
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

const order: OrderDto = {
  id: "o1",
  cartId: "c1",
  totalCents: 2250,
  createdAt,
  lines: [
    { bookId: "b1", qty: 2, unitPriceCents: 1000 },
    { bookId: "b2", qty: 1, unitPriceCents: 250 },
  ],
};

describe("PrismaOrderRepository (contract)", () => {
  test("findById returns null when no order exists", async () => {
    expect(await repo.findById("missing")).toBeNull();
  });

  test("create persists an order and its lines; findById reconstructs the same DTO", async () => {
    await repo.create(order);
    const loaded = await repo.findById("o1");
    expect(loaded?.id).toBe("o1");
    expect(loaded?.cartId).toBe("c1");
    expect(loaded?.totalCents).toBe(2250);
    expect(loaded?.createdAt.toISOString()).toBe(createdAt.toISOString());
    expect(
      loaded?.lines.sort((a, b) => a.bookId.localeCompare(b.bookId)),
    ).toEqual([
      { bookId: "b1", qty: 2, unitPriceCents: 1000 },
      { bookId: "b2", qty: 1, unitPriceCents: 250 },
    ]);
  });
});

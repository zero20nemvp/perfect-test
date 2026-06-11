import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { freshDb, type TestDb } from "./_fixtures.ts";
import { PrismaUnitOfWork } from "../../src/adapters/prisma_unit_of_work.ts";
import { PrismaContext } from "../../src/adapters/prisma_context.ts";
import { PrismaBookRepository } from "../../src/adapters/prisma_book_repository.ts";

let db: TestDb;
let ctx: PrismaContext;
let uow: PrismaUnitOfWork;
let books: PrismaBookRepository;

beforeEach(async () => {
  db = await freshDb();
  ctx = new PrismaContext(db.prisma);
  uow = new PrismaUnitOfWork(db.prisma, ctx);
  books = new PrismaBookRepository(ctx);
  await db.prisma.book.create({
    data: { id: "b1", title: "T", author: "A", priceCents: 100, stock: 5 },
  });
});
afterEach(async () => {
  await db.close();
});

describe("PrismaUnitOfWork (contract)", () => {
  test("returns the value produced by the work callback when it succeeds", async () => {
    const result = await uow.withTransaction(async () => 42);
    expect(result).toBe(42);
  });

  test("rolls back writes performed via repositories when the work throws", async () => {
    await expect(
      uow.withTransaction(async () => {
        await books.decrementStock("b1", 3);
        throw new Error("boom");
      }),
    ).rejects.toThrow(/boom/);
    expect((await books.findById("b1"))?.stock).toBe(5);
  });

  test("commits writes performed via repositories when the work resolves", async () => {
    await uow.withTransaction(async () => {
      await books.decrementStock("b1", 2);
    });
    expect((await books.findById("b1"))?.stock).toBe(3);
  });
});

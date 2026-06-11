import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { freshDb, type TestDb } from "./_fixtures.ts";
import { PrismaBookRepository } from "../../src/adapters/prisma_book_repository.ts";
import { PrismaContext } from "../../src/adapters/prisma_context.ts";
import type { BookDto } from "../../src/domain/dtos.ts";

let db: TestDb;
let repo: PrismaBookRepository;

const seeds: BookDto[] = [
  { id: "b1", title: "Refactoring", author: "Fowler", priceCents: 4999, stock: 3 },
  { id: "b2", title: "DDD", author: "Evans", priceCents: 5999, stock: 2 },
];

beforeEach(async () => {
  db = await freshDb();
  repo = new PrismaBookRepository(new PrismaContext(db.prisma));
});
afterEach(async () => {
  await db.close();
});

describe("PrismaBookRepository.upsertMany (contract)", () => {
  test("inserts books that do not yet exist", async () => {
    await repo.upsertMany(seeds);
    const all = await repo.findAll();
    expect(all.map((b) => b.id).sort()).toEqual(["b1", "b2"]);
  });

  test("updates books that already exist (by id)", async () => {
    await repo.upsertMany(seeds);
    await repo.upsertMany([
      { ...seeds[0]!, title: "Refactoring 2e", priceCents: 5499, stock: 10 },
    ]);
    const got = await repo.findById("b1");
    expect(got?.title).toBe("Refactoring 2e");
    expect(got?.priceCents).toBe(5499);
    expect(got?.stock).toBe(10);
  });

  test("is idempotent when called twice with the same input", async () => {
    await repo.upsertMany(seeds);
    await repo.upsertMany(seeds);
    expect((await repo.findAll()).length).toBe(2);
  });

  test("accepts an empty list as a no-op", async () => {
    await repo.upsertMany([]);
    expect(await repo.findAll()).toEqual([]);
  });
});

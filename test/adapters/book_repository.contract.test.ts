import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { freshDb, type TestDb } from "./_fixtures.ts";
import { PrismaBookRepository } from "../../src/adapters/prisma_book_repository.ts";
import { PrismaContext } from "../../src/adapters/prisma_context.ts";

let db: TestDb;
let repo: PrismaBookRepository;

beforeEach(async () => {
  db = await freshDb();
  repo = new PrismaBookRepository(new PrismaContext(db.prisma));
});
afterEach(async () => {
  await db.close();
});

async function seed(id: string, stock = 5, priceCents = 1000) {
  await db.prisma.book.create({
    data: { id, title: `T-${id}`, author: `A-${id}`, priceCents, stock },
  });
}

describe("PrismaBookRepository (contract)", () => {
  test("findAll returns rows mapped to BookDto shape", async () => {
    await seed("b1");
    await seed("b2", 7, 250);
    const all = await repo.findAll();
    expect(all.map((b) => b.id).sort()).toEqual(["b1", "b2"]);
    const b2 = all.find((b) => b.id === "b2")!;
    expect(b2).toEqual({
      id: "b2",
      title: "T-b2",
      author: "A-b2",
      priceCents: 250,
      stock: 7,
    });
  });

  test("findAll returns [] when there are no books", async () => {
    expect(await repo.findAll()).toEqual([]);
  });

  test("findById returns the row when it exists", async () => {
    await seed("b1");
    expect((await repo.findById("b1"))?.id).toBe("b1");
  });

  test("findById returns null for an unknown id", async () => {
    expect(await repo.findById("missing")).toBeNull();
  });

  test("decrementStock reduces stock by qty", async () => {
    await seed("b1", 10);
    await repo.decrementStock("b1", 3);
    const after = await repo.findById("b1");
    expect(after?.stock).toBe(7);
  });

  test("decrementStock rejects when qty exceeds stock", async () => {
    await seed("b1", 2);
    await expect(repo.decrementStock("b1", 3)).rejects.toThrow();
    const after = await repo.findById("b1");
    expect(after?.stock).toBe(2);
  });
});

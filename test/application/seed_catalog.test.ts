import { test, expect, describe, mock } from "bun:test";
import { SeedCatalogService } from "../../src/application/seed_catalog.ts";
import type { BookCatalogWriter } from "../../src/domain/ports.ts";
import type { BookDto } from "../../src/domain/dtos.ts";

function buildWriter() {
  const calls: BookDto[][] = [];
  const writer: BookCatalogWriter = {
    upsertMany: mock(async (books: BookDto[]) => {
      calls.push(books);
    }),
  };
  return { writer, calls };
}

const books: BookDto[] = [
  { id: "b1", title: "T1", author: "A1", priceCents: 100, stock: 1 },
  { id: "b2", title: "T2", author: "A2", priceCents: 200, stock: 2 },
];

describe("SeedCatalogService", () => {
  test("delegates the provided books to the writer once", async () => {
    const m = buildWriter();
    const svc = new SeedCatalogService(m.writer);
    await svc.execute({ books });
    expect(m.calls).toEqual([books]);
  });

  test("returns the number of books seeded", async () => {
    const m = buildWriter();
    const svc = new SeedCatalogService(m.writer);
    const result = await svc.execute({ books });
    expect(result).toEqual({ count: 2 });
  });

  test("accepts an empty list", async () => {
    const m = buildWriter();
    const svc = new SeedCatalogService(m.writer);
    const result = await svc.execute({ books: [] });
    expect(m.calls).toEqual([[]]);
    expect(result).toEqual({ count: 0 });
  });
});

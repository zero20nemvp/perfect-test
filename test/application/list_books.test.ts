import { test, expect, describe, mock } from "bun:test";
import { ListBooksService } from "../../src/application/list_books.ts";
import type { BookRepository } from "../../src/domain/ports.ts";
import type { BookDto } from "../../src/domain/dtos.ts";

const book: BookDto = {
  id: "b1",
  title: "Refactoring",
  author: "Fowler",
  priceCents: 4999,
  stock: 3,
};

const bookRepo = (findAll: () => Promise<BookDto[]>): BookRepository => ({
  findAll: mock(findAll),
  findById: mock(async () => null),
  decrementStock: mock(async () => {}),
});

describe("ListBooksService", () => {
  test("returns every book from the repository", async () => {
    const svc = new ListBooksService(bookRepo(async () => [book]));
    expect(await svc.execute()).toEqual([book]);
  });

  test("returns an empty list when no books exist", async () => {
    const svc = new ListBooksService(bookRepo(async () => []));
    expect(await svc.execute()).toEqual([]);
  });
});

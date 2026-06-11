import type { BookDto } from "../domain/dtos.ts";

export const DEFAULT_CATALOG: BookDto[] = [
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
  {
    id: "b3",
    title: "The Pragmatic Programmer",
    author: "Hunt & Thomas",
    priceCents: 3499,
    stock: 5,
  },
];

import { test, expect, describe } from "bun:test";
import { createOrderFromCart } from "../../src/domain/order.ts";
import type { BookDto, CartDto } from "../../src/domain/dtos.ts";

const book = (over: Partial<BookDto> = {}): BookDto => ({
  id: "b1",
  title: "T",
  author: "A",
  priceCents: 1000,
  stock: 5,
  ...over,
});

const createdAt = new Date("2026-06-11T12:00:00Z");

describe("createOrderFromCart", () => {
  test("builds an order with lines matching cart items at current prices", () => {
    const cart: CartDto = {
      id: "c1",
      items: [
        { bookId: "b1", qty: 2 },
        { bookId: "b2", qty: 1 },
      ],
    };
    const books = new Map<string, BookDto>([
      ["b1", book({ id: "b1", priceCents: 1000 })],
      ["b2", book({ id: "b2", priceCents: 250 })],
    ]);
    const order = createOrderFromCart({
      id: "o1",
      cart,
      booksById: books,
      createdAt,
    });
    expect(order).toEqual({
      id: "o1",
      cartId: "c1",
      totalCents: 2250,
      createdAt,
      lines: [
        { bookId: "b1", qty: 2, unitPriceCents: 1000 },
        { bookId: "b2", qty: 1, unitPriceCents: 250 },
      ],
    });
  });

  test("rejects an empty cart", () => {
    expect(() =>
      createOrderFromCart({
        id: "o1",
        cart: { id: "c1", items: [] },
        booksById: new Map(),
        createdAt,
      }),
    ).toThrow(/empty cart/);
  });

  test("rejects when stock is insufficient for any item", () => {
    const cart: CartDto = { id: "c1", items: [{ bookId: "b1", qty: 6 }] };
    const books = new Map<string, BookDto>([
      ["b1", book({ id: "b1", stock: 5 })],
    ]);
    expect(() =>
      createOrderFromCart({ id: "o1", cart, booksById: books, createdAt }),
    ).toThrow(/insufficient stock/);
  });

  test("rejects when a cart item references an unknown book", () => {
    const cart: CartDto = { id: "c1", items: [{ bookId: "missing", qty: 1 }] };
    expect(() =>
      createOrderFromCart({
        id: "o1",
        cart,
        booksById: new Map(),
        createdAt,
      }),
    ).toThrow(/unknown book/);
  });
});

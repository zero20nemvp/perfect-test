import { test, expect, describe } from "bun:test";
import { addItem, cartTotalCents } from "../../src/domain/cart.ts";
import type { BookDto, CartDto } from "../../src/domain/dtos.ts";

const book = (over: Partial<BookDto> = {}): BookDto => ({
  id: "b1",
  title: "T",
  author: "A",
  priceCents: 1000,
  stock: 5,
  ...over,
});

const emptyCart: CartDto = { id: "c1", items: [] };

describe("addItem", () => {
  test("adds a new item to an empty cart", () => {
    const next = addItem(emptyCart, "b1", 2);
    expect(next.items).toEqual([{ bookId: "b1", qty: 2 }]);
  });

  test("merges qty when item already present", () => {
    const cart: CartDto = { id: "c1", items: [{ bookId: "b1", qty: 1 }] };
    const next = addItem(cart, "b1", 3);
    expect(next.items).toEqual([{ bookId: "b1", qty: 4 }]);
  });

  test("does not mutate the input cart", () => {
    const next = addItem(emptyCart, "b1", 1);
    expect(emptyCart.items).toEqual([]);
    expect(next).not.toBe(emptyCart);
  });

  test("rejects qty < 1", () => {
    expect(() => addItem(emptyCart, "b1", 0)).toThrow(/qty must be >= 1/);
  });

  test("appends a different book without touching the first", () => {
    const cart: CartDto = { id: "c1", items: [{ bookId: "b1", qty: 1 }] };
    const next = addItem(cart, "b2", 2);
    expect(next.items).toEqual([
      { bookId: "b1", qty: 1 },
      { bookId: "b2", qty: 2 },
    ]);
  });
});

describe("cartTotalCents", () => {
  test("sums qty × unit price across items", () => {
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
    expect(cartTotalCents(cart, books)).toBe(2250);
  });

  test("empty cart totals zero", () => {
    expect(cartTotalCents(emptyCart, new Map())).toBe(0);
  });

  test("throws if a cart item references an unknown book", () => {
    const cart: CartDto = { id: "c1", items: [{ bookId: "missing", qty: 1 }] };
    expect(() => cartTotalCents(cart, new Map())).toThrow(/unknown book/);
  });
});

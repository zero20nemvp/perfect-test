import { test, expect, describe } from "bun:test";
import {
  BookDto,
  CartItemDto,
  CartDto,
  OrderLineDto,
  OrderDto,
} from "../../src/domain/dtos.ts";

describe("BookDto", () => {
  test("accepts a well-formed book", () => {
    const parsed = BookDto.parse({
      id: "b1",
      title: "Refactoring",
      author: "Martin Fowler",
      priceCents: 4999,
      stock: 3,
    });
    expect(parsed.title).toBe("Refactoring");
  });

  test("rejects negative price", () => {
    expect(() =>
      BookDto.parse({
        id: "b1",
        title: "X",
        author: "Y",
        priceCents: -1,
        stock: 1,
      }),
    ).toThrow();
  });

  test("rejects negative stock", () => {
    expect(() =>
      BookDto.parse({
        id: "b1",
        title: "X",
        author: "Y",
        priceCents: 100,
        stock: -1,
      }),
    ).toThrow();
  });

  test("rejects non-integer price", () => {
    expect(() =>
      BookDto.parse({
        id: "b1",
        title: "X",
        author: "Y",
        priceCents: 1.5,
        stock: 1,
      }),
    ).toThrow();
  });
});

describe("CartItemDto", () => {
  test("accepts qty >= 1", () => {
    expect(CartItemDto.parse({ bookId: "b1", qty: 2 }).qty).toBe(2);
  });

  test("rejects qty < 1", () => {
    expect(() => CartItemDto.parse({ bookId: "b1", qty: 0 })).toThrow();
  });
});

describe("CartDto", () => {
  test("accepts a cart with items", () => {
    const cart = CartDto.parse({
      id: "c1",
      items: [{ bookId: "b1", qty: 1 }],
    });
    expect(cart.items).toHaveLength(1);
  });

  test("accepts an empty cart", () => {
    expect(CartDto.parse({ id: "c1", items: [] }).items).toEqual([]);
  });
});

describe("OrderLineDto", () => {
  test("accepts a well-formed line", () => {
    const line = OrderLineDto.parse({
      bookId: "b1",
      qty: 2,
      unitPriceCents: 999,
    });
    expect(line.qty).toBe(2);
  });
});

describe("OrderDto", () => {
  test("accepts a well-formed order", () => {
    const order = OrderDto.parse({
      id: "o1",
      cartId: "c1",
      totalCents: 1998,
      createdAt: new Date("2026-06-11T00:00:00Z"),
      lines: [{ bookId: "b1", qty: 2, unitPriceCents: 999 }],
    });
    expect(order.totalCents).toBe(1998);
  });
});

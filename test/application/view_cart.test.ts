import { test, expect, describe, mock } from "bun:test";
import { ViewCartService } from "../../src/application/view_cart.ts";
import type {
  BookRepository,
  CartRepository,
} from "../../src/domain/ports.ts";
import type { BookDto, CartDto } from "../../src/domain/dtos.ts";

const b1: BookDto = {
  id: "b1",
  title: "T1",
  author: "A1",
  priceCents: 1000,
  stock: 5,
};
const b2: BookDto = {
  id: "b2",
  title: "T2",
  author: "A2",
  priceCents: 250,
  stock: 5,
};

function build(cart: CartDto, catalog: BookDto[]) {
  const books: BookRepository = {
    findAll: mock(async () => catalog),
    findById: mock(async (id: string) => catalog.find((b) => b.id === id) ?? null),
    decrementStock: mock(async () => {}),
  };
  const carts: CartRepository = {
    load: mock(async () => cart),
    save: mock(async () => {}),
    clear: mock(async () => {}),
  };
  return { books, carts };
}

describe("ViewCartService", () => {
  test("returns the cart, referenced books, and total in cents", async () => {
    const cart: CartDto = {
      id: "c1",
      items: [
        { bookId: "b1", qty: 2 },
        { bookId: "b2", qty: 1 },
      ],
    };
    const m = build(cart, [b1, b2]);
    const svc = new ViewCartService(m.books, m.carts);
    const view = await svc.execute({ cartId: "c1" });
    expect(view.cart).toEqual(cart);
    expect(view.books).toEqual([b1, b2]);
    expect(view.totalCents).toBe(2250);
  });

  test("returns total zero for an empty cart", async () => {
    const cart: CartDto = { id: "c1", items: [] };
    const m = build(cart, []);
    const svc = new ViewCartService(m.books, m.carts);
    const view = await svc.execute({ cartId: "c1" });
    expect(view.totalCents).toBe(0);
    expect(view.books).toEqual([]);
  });

  test("throws when the cart references an unknown book", async () => {
    const cart: CartDto = {
      id: "c1",
      items: [{ bookId: "missing", qty: 1 }],
    };
    const m = build(cart, []);
    const svc = new ViewCartService(m.books, m.carts);
    await expect(svc.execute({ cartId: "c1" })).rejects.toThrow(/unknown book/);
  });
});

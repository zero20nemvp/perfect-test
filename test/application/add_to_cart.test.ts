import { test, expect, describe, mock } from "bun:test";
import { AddToCartService } from "../../src/application/add_to_cart.ts";
import type {
  BookRepository,
  CartRepository,
} from "../../src/domain/ports.ts";
import type { BookDto, CartDto } from "../../src/domain/dtos.ts";

const book: BookDto = {
  id: "b1",
  title: "T",
  author: "A",
  priceCents: 1000,
  stock: 5,
};

interface Mocks {
  books: BookRepository;
  carts: CartRepository;
  saved: CartDto[];
}

function build(opts: {
  cart?: CartDto;
  book?: BookDto | null;
} = {}): Mocks {
  const cart = opts.cart ?? { id: "c1", items: [] };
  const saved: CartDto[] = [];
  const books: BookRepository = {
    findAll: mock(async () => []),
    findById: mock(async (id: string) =>
      opts.book === undefined ? (id === "b1" ? book : null) : opts.book,
    ),
    decrementStock: mock(async () => {}),
  };
  const carts: CartRepository = {
    load: mock(async () => cart),
    save: mock(async (c: CartDto) => {
      saved.push(c);
    }),
    clear: mock(async () => {}),
  };
  return { books, carts, saved };
}

describe("AddToCartService", () => {
  test("saves a cart containing the added item", async () => {
    const m = build();
    const svc = new AddToCartService(m.books, m.carts);
    const result = await svc.execute({ cartId: "c1", bookId: "b1", qty: 2 });
    expect(result.items).toEqual([{ bookId: "b1", qty: 2 }]);
    expect(m.saved).toHaveLength(1);
    expect(m.saved[0]!.items).toEqual([{ bookId: "b1", qty: 2 }]);
  });

  test("rejects when the book does not exist", async () => {
    const m = build({ book: null });
    const svc = new AddToCartService(m.books, m.carts);
    await expect(
      svc.execute({ cartId: "c1", bookId: "missing", qty: 1 }),
    ).rejects.toThrow(/unknown book/);
    expect(m.saved).toHaveLength(0);
  });

  test("rejects when qty would exceed available stock", async () => {
    const m = build({
      cart: { id: "c1", items: [{ bookId: "b1", qty: 4 }] },
      book: { ...book, stock: 5 },
    });
    const svc = new AddToCartService(m.books, m.carts);
    await expect(
      svc.execute({ cartId: "c1", bookId: "b1", qty: 2 }),
    ).rejects.toThrow(/insufficient stock/);
    expect(m.saved).toHaveLength(0);
  });
});

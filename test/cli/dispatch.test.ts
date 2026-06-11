import { test, expect, describe, mock } from "bun:test";
import { dispatch, type CliServices } from "../../src/cli/dispatch.ts";
import { DEFAULT_CATALOG } from "../../src/cli/default_catalog.ts";
import type { BookDto, CartDto, OrderDto } from "../../src/domain/dtos.ts";

const book: BookDto = {
  id: "b1",
  title: "Refactoring",
  author: "Fowler",
  priceCents: 4999,
  stock: 3,
};

interface CapturedIo {
  out: string[];
  err: string[];
}

function captureIo(): { io: { out: (s: string) => void; err: (s: string) => void }; captured: CapturedIo } {
  const captured: CapturedIo = { out: [], err: [] };
  return {
    io: {
      out: (s: string) => captured.out.push(s),
      err: (s: string) => captured.err.push(s),
    },
    captured,
  };
}

function stubServices(over: Partial<CliServices> = {}): CliServices {
  return {
    listBooks: { execute: mock(async () => [book]) },
    addToCart: mock(async () => ({ id: "c", items: [] }) as CartDto) as never,
    viewCart: mock(async () => ({ cart: { id: "c", items: [] }, books: [], totalCents: 0 })) as never,
    checkout: mock(async () => ({}) as OrderDto) as never,
    seedCatalog: { execute: mock(async () => ({ count: 0 })) },
    ...over,
  } as CliServices;
}

describe("dispatch", () => {
  test("list: prints catalog with title/author/price/stock and returns 0", async () => {
    const { io, captured } = captureIo();
    const code = await dispatch(stubServices(), { cartId: "c1" }, ["list"], io);
    expect(code).toBe(0);
    expect(captured.out.join("")).toContain("Refactoring");
    expect(captured.out.join("")).toContain("Fowler");
    expect(captured.out.join("")).toContain("49.99");
  });

  test("list: prints a friendly message when the catalog is empty", async () => {
    const { io, captured } = captureIo();
    const svc = stubServices({ listBooks: { execute: mock(async () => []) } });
    const code = await dispatch(svc, { cartId: "c1" }, ["list"], io);
    expect(code).toBe(0);
    expect(captured.out.join("").toLowerCase()).toContain("no books");
  });

  test("add: invokes the addToCart workflow with parsed qty and returns 0", async () => {
    const exec = mock(async () => ({ id: "c1", items: [{ bookId: "b1", qty: 2 }] }) as CartDto);
    const svc = stubServices({ addToCart: { execute: exec } as never });
    const { io, captured } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["add", "b1", "2"], io);
    expect(code).toBe(0);
    expect(exec).toHaveBeenCalledWith({ cartId: "c1", bookId: "b1", qty: 2 });
    expect(captured.out.join("")).toContain("Added 2");
  });

  test("add: defaults qty to 1 when omitted", async () => {
    const exec = mock(async () => ({ id: "c1", items: [{ bookId: "b1", qty: 1 }] }) as CartDto);
    const svc = stubServices({ addToCart: { execute: exec } as never });
    const { io } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["add", "b1"], io);
    expect(code).toBe(0);
    expect(exec).toHaveBeenCalledWith({ cartId: "c1", bookId: "b1", qty: 1 });
  });

  test("add: missing bookId prints error and returns 2", async () => {
    const { io, captured } = captureIo();
    const code = await dispatch(stubServices(), { cartId: "c1" }, ["add"], io);
    expect(code).toBe(2);
    expect(captured.err.join("").toLowerCase()).toContain("bookid");
  });

  test("add: non-integer qty prints error and returns 2", async () => {
    const { io, captured } = captureIo();
    const code = await dispatch(stubServices(), { cartId: "c1" }, ["add", "b1", "abc"], io);
    expect(code).toBe(2);
    expect(captured.err.join("").toLowerCase()).toContain("invalid qty");
  });

  test("add: zero qty prints error and returns 2", async () => {
    const { io, captured } = captureIo();
    const code = await dispatch(stubServices(), { cartId: "c1" }, ["add", "b1", "0"], io);
    expect(code).toBe(2);
    expect(captured.err.join("").toLowerCase()).toContain("invalid qty");
  });

  test("add: workflow error is printed and returns 1", async () => {
    const svc = stubServices({
      addToCart: { execute: mock(async () => { throw new Error("unknown book: ghost"); }) } as never,
    });
    const { io, captured } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["add", "ghost", "1"], io);
    expect(code).toBe(1);
    expect(captured.err.join("")).toContain("unknown book");
  });

  test("cart: renders items and total", async () => {
    const svc = stubServices({
      viewCart: {
        execute: mock(async () => ({
          cart: { id: "c1", items: [{ bookId: "b1", qty: 2 }] },
          books: [book],
          totalCents: 9998,
        })),
      } as never,
    });
    const { io, captured } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["cart"], io);
    expect(code).toBe(0);
    const out = captured.out.join("");
    expect(out).toContain("Refactoring");
    expect(out).toContain("99.98");
  });

  test("cart: prints empty message when there are no items", async () => {
    const svc = stubServices({
      viewCart: {
        execute: mock(async () => ({
          cart: { id: "c1", items: [] },
          books: [],
          totalCents: 0,
        })),
      } as never,
    });
    const { io, captured } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["cart"], io);
    expect(code).toBe(0);
    expect(captured.out.join("").toLowerCase()).toContain("empty");
  });

  test("checkout: prints order id and total on success", async () => {
    const order: OrderDto = {
      id: "o-xyz",
      cartId: "c1",
      totalCents: 12345,
      createdAt: new Date("2026-06-11T12:00:00Z"),
      lines: [],
    };
    const svc = stubServices({ checkout: { execute: mock(async () => order) } as never });
    const { io, captured } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["checkout"], io);
    expect(code).toBe(0);
    expect(captured.out.join("")).toMatch(/Order\s+o-xyz\s+placed/);
    expect(captured.out.join("")).toContain("123.45");
  });

  test("checkout: workflow error is printed and returns 1", async () => {
    const svc = stubServices({
      checkout: {
        execute: mock(async () => {
          throw new Error("cannot order an empty cart");
        }),
      } as never,
    });
    const { io, captured } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["checkout"], io);
    expect(code).toBe(1);
    expect(captured.err.join("")).toContain("empty cart");
  });

  test("seed: invokes SeedCatalog with the default catalog and prints count", async () => {
    const exec = mock(async () => ({ count: DEFAULT_CATALOG.length }));
    const svc = stubServices({ seedCatalog: { execute: exec } });
    const { io, captured } = captureIo();
    const code = await dispatch(svc, { cartId: "c1" }, ["seed"], io);
    expect(code).toBe(0);
    expect(exec).toHaveBeenCalledWith({ books: DEFAULT_CATALOG });
    expect(captured.out.join("")).toContain(`Seeded ${DEFAULT_CATALOG.length} books`);
  });

  test("unknown command prints usage and returns 2", async () => {
    const { io, captured } = captureIo();
    const code = await dispatch(stubServices(), { cartId: "c1" }, ["frobnicate"], io);
    expect(code).toBe(2);
    expect(captured.err.join("").toLowerCase()).toContain("usage");
  });

  test("no command prints usage and returns 2", async () => {
    const { io, captured } = captureIo();
    const code = await dispatch(stubServices(), { cartId: "c1" }, [], io);
    expect(code).toBe(2);
    expect(captured.err.join("").toLowerCase()).toContain("usage");
  });
});

describe("DEFAULT_CATALOG", () => {
  test("contains at least one book with valid fields", () => {
    expect(DEFAULT_CATALOG.length).toBeGreaterThan(0);
    for (const b of DEFAULT_CATALOG) {
      expect(b.id.length).toBeGreaterThan(0);
      expect(b.title.length).toBeGreaterThan(0);
      expect(b.priceCents).toBeGreaterThanOrEqual(0);
      expect(b.stock).toBeGreaterThanOrEqual(0);
    }
  });

  test("ids are unique", () => {
    const ids = DEFAULT_CATALOG.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

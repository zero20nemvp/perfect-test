import { test, expect, describe, mock } from "bun:test";
import { CheckoutService } from "../../src/application/checkout.ts";
import type {
  BookRepository,
  CartRepository,
  OrderRepository,
  UnitOfWork,
  Clock,
  IdGenerator,
} from "../../src/domain/ports.ts";
import type { BookDto, CartDto, OrderDto } from "../../src/domain/dtos.ts";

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

interface Mocks {
  books: BookRepository;
  carts: CartRepository;
  orders: OrderRepository;
  uow: UnitOfWork;
  clock: Clock;
  ids: IdGenerator;
  events: string[];
  ordersCreated: OrderDto[];
  decremented: Array<{ id: string; qty: number }>;
  cleared: string[];
  txCount: number;
}

function build(cart: CartDto, catalog: BookDto[]): Mocks {
  const events: string[] = [];
  const ordersCreated: OrderDto[] = [];
  const decremented: Array<{ id: string; qty: number }> = [];
  const cleared: string[] = [];
  let txCount = 0;
  const books: BookRepository = {
    findAll: mock(async () => catalog),
    findById: mock(async (id: string) => catalog.find((b) => b.id === id) ?? null),
    decrementStock: mock(async (id: string, qty: number) => {
      events.push(`decrement:${id}:${qty}`);
      decremented.push({ id, qty });
    }),
  };
  const carts: CartRepository = {
    load: mock(async () => cart),
    save: mock(async () => {}),
    clear: mock(async (id: string) => {
      events.push(`clear:${id}`);
      cleared.push(id);
    }),
  };
  const orders: OrderRepository = {
    create: mock(async (o: OrderDto) => {
      events.push(`create:${o.id}`);
      ordersCreated.push(o);
    }),
    findById: mock(async () => null),
  };
  const uow: UnitOfWork = {
    withTransaction: mock(async <T>(work: () => Promise<T>): Promise<T> => {
      txCount++;
      events.push("tx:begin");
      const result = await work();
      events.push("tx:commit");
      return result;
    }),
  };
  const clock: Clock = { now: mock(() => new Date("2026-06-11T12:00:00Z")) };
  const ids: IdGenerator = { newId: mock(() => "o1") };
  return {
    books,
    carts,
    orders,
    uow,
    clock,
    ids,
    events,
    ordersCreated,
    decremented,
    cleared,
    get txCount() {
      return txCount;
    },
  } as Mocks;
}

describe("CheckoutService", () => {
  test("creates the order, decrements stock per line, and clears the cart, all inside one transaction", async () => {
    const cart: CartDto = {
      id: "c1",
      items: [
        { bookId: "b1", qty: 2 },
        { bookId: "b2", qty: 1 },
      ],
    };
    const m = build(cart, [b1, b2]);
    const svc = new CheckoutService(m.books, m.carts, m.orders, m.uow, m.clock, m.ids);
    const order = await svc.execute({ cartId: "c1" });
    expect(order).toEqual({
      id: "o1",
      cartId: "c1",
      totalCents: 2250,
      createdAt: new Date("2026-06-11T12:00:00Z"),
      lines: [
        { bookId: "b1", qty: 2, unitPriceCents: 1000 },
        { bookId: "b2", qty: 1, unitPriceCents: 250 },
      ],
    });
    expect(m.ordersCreated).toEqual([order]);
    expect(m.decremented).toEqual([
      { id: "b1", qty: 2 },
      { id: "b2", qty: 1 },
    ]);
    expect(m.cleared).toEqual(["c1"]);
    expect(m.events[0]).toBe("tx:begin");
    expect(m.events[m.events.length - 1]).toBe("tx:commit");
    expect(m.events.filter((e) => e === "tx:begin")).toHaveLength(1);
  });

  test("rejects checkout of an empty cart and does not begin a transaction", async () => {
    const cart: CartDto = { id: "c1", items: [] };
    const m = build(cart, []);
    const svc = new CheckoutService(m.books, m.carts, m.orders, m.uow, m.clock, m.ids);
    await expect(svc.execute({ cartId: "c1" })).rejects.toThrow(/empty cart/);
    expect(m.events).toEqual([]);
    expect(m.ordersCreated).toEqual([]);
  });

  test("rejects when stock is insufficient and does not create an order", async () => {
    const cart: CartDto = { id: "c1", items: [{ bookId: "b1", qty: 99 }] };
    const m = build(cart, [b1]);
    const svc = new CheckoutService(m.books, m.carts, m.orders, m.uow, m.clock, m.ids);
    await expect(svc.execute({ cartId: "c1" })).rejects.toThrow(/insufficient stock/);
    expect(m.ordersCreated).toEqual([]);
    expect(m.decremented).toEqual([]);
    expect(m.cleared).toEqual([]);
  });

  test("rejects when a cart item references an unknown book", async () => {
    const cart: CartDto = { id: "c1", items: [{ bookId: "missing", qty: 1 }] };
    const m = build(cart, []);
    const svc = new CheckoutService(m.books, m.carts, m.orders, m.uow, m.clock, m.ids);
    await expect(svc.execute({ cartId: "c1" })).rejects.toThrow(/unknown book/);
  });
});

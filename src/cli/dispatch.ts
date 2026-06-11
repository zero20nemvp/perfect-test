import type { ListBooks } from "../application/list_books.ts";
import type { AddToCart } from "../application/add_to_cart.ts";
import type { ViewCart } from "../application/view_cart.ts";
import type { Checkout } from "../application/checkout.ts";
import type { SeedCatalog } from "../application/seed_catalog.ts";
import type { BookDto, CartDto, OrderDto } from "../domain/dtos.ts";
import { DEFAULT_CATALOG } from "./default_catalog.ts";

export interface CliServices {
  listBooks: ListBooks;
  addToCart: AddToCart;
  viewCart: ViewCart;
  checkout: Checkout;
  seedCatalog: SeedCatalog;
}

export interface CliIo {
  out: (s: string) => void;
  err: (s: string) => void;
}

export interface CliConfig {
  cartId: string;
}

const USAGE =
  "usage: bookstore list | add <bookId> [qty] | cart | checkout | seed";

function fmtPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

function renderList(books: BookDto[]): string {
  if (books.length === 0) {
    return "(no books in stock)\n";
  }
  const lines = [
    "ID    TITLE                              AUTHOR              PRICE    STOCK",
  ];
  for (const b of books) {
    lines.push(
      `${b.id.padEnd(6)}${b.title.padEnd(35)}${b.author.padEnd(20)}${fmtPrice(b.priceCents).padStart(7)}${String(b.stock).padStart(8)}`,
    );
  }
  return lines.join("\n") + "\n";
}

function renderCart(view: {
  cart: CartDto;
  books: BookDto[];
  totalCents: number;
}): string {
  if (view.cart.items.length === 0) {
    return "Cart is empty.\n";
  }
  const byId = new Map(view.books.map((b) => [b.id, b] as const));
  const lines = ["TITLE                              QTY    LINE TOTAL"];
  for (const item of view.cart.items) {
    const book = byId.get(item.bookId)!;
    const line = book.priceCents * item.qty;
    lines.push(
      `${book.title.padEnd(35)}${String(item.qty).padStart(3)}${fmtPrice(line).padStart(13)}`,
    );
  }
  lines.push(`TOTAL: ${fmtPrice(view.totalCents)}`);
  return lines.join("\n") + "\n";
}

function renderOrder(order: OrderDto): string {
  return `Order ${order.id} placed — total ${fmtPrice(order.totalCents)}\n`;
}

export async function dispatch(
  services: CliServices,
  config: CliConfig,
  argv: readonly string[],
  io: CliIo,
): Promise<number> {
  const [cmd, ...rest] = argv;
  switch (cmd) {
    case "list": {
      const books = await services.listBooks.execute();
      io.out(renderList(books));
      return 0;
    }
    case "add": {
      const [bookId, qtyStr] = rest;
      if (!bookId) {
        io.err("add requires a bookId\n");
        return 2;
      }
      const qty = qtyStr === undefined ? 1 : Number.parseInt(qtyStr, 10);
      if (!Number.isInteger(qty) || qty < 1) {
        io.err(`invalid qty: ${qtyStr}\n`);
        return 2;
      }
      try {
        await services.addToCart.execute({
          cartId: config.cartId,
          bookId,
          qty,
        });
      } catch (e) {
        io.err(`${(e as Error).message}\n`);
        return 1;
      }
      io.out(`Added ${qty} × ${bookId} to cart\n`);
      return 0;
    }
    case "cart": {
      const view = await services.viewCart.execute({ cartId: config.cartId });
      io.out(renderCart(view));
      return 0;
    }
    case "checkout": {
      try {
        const order = await services.checkout.execute({
          cartId: config.cartId,
        });
        io.out(renderOrder(order));
        return 0;
      } catch (e) {
        io.err(`${(e as Error).message}\n`);
        return 1;
      }
    }
    case "seed": {
      const { count } = await services.seedCatalog.execute({
        books: DEFAULT_CATALOG,
      });
      io.out(`Seeded ${count} books\n`);
      return 0;
    }
  }
  io.err(`${USAGE}\n`);
  return 2;
}

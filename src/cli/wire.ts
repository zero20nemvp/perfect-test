import type { PrismaClient } from "@prisma/client";
import { PrismaContext } from "../adapters/prisma_context.ts";
import { PrismaBookRepository } from "../adapters/prisma_book_repository.ts";
import { PrismaCartRepository } from "../adapters/prisma_cart_repository.ts";
import { PrismaOrderRepository } from "../adapters/prisma_order_repository.ts";
import { PrismaUnitOfWork } from "../adapters/prisma_unit_of_work.ts";
import { SystemClock } from "../adapters/system_clock.ts";
import { CryptoIdGenerator } from "../adapters/crypto_id_generator.ts";
import { ListBooksService } from "../application/list_books.ts";
import { AddToCartService } from "../application/add_to_cart.ts";
import { ViewCartService } from "../application/view_cart.ts";
import { CheckoutService } from "../application/checkout.ts";
import { SeedCatalogService } from "../application/seed_catalog.ts";
import type { CliServices } from "./dispatch.ts";

export function wire(prisma: PrismaClient): CliServices {
  const ctx = new PrismaContext(prisma);
  const books = new PrismaBookRepository(ctx);
  const carts = new PrismaCartRepository(ctx);
  const orders = new PrismaOrderRepository(ctx);
  const uow = new PrismaUnitOfWork(prisma, ctx);
  const clock = new SystemClock();
  const ids = new CryptoIdGenerator();
  return {
    listBooks: new ListBooksService(books),
    addToCart: new AddToCartService(books, carts),
    viewCart: new ViewCartService(books, carts),
    checkout: new CheckoutService(books, carts, orders, uow, clock, ids),
    seedCatalog: new SeedCatalogService(books),
  };
}

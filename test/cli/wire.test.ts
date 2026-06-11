import { test, expect, describe, beforeEach, afterEach } from "bun:test";
import { freshDb, type TestDb } from "../adapters/_fixtures.ts";
import { wire } from "../../src/cli/wire.ts";

let db: TestDb;
beforeEach(async () => {
  db = await freshDb();
});
afterEach(async () => {
  await db.close();
});

describe("wire", () => {
  test("returns a CliServices object with every workflow service wired", () => {
    const services = wire(db.prisma);
    expect(typeof services.listBooks.execute).toBe("function");
    expect(typeof services.addToCart.execute).toBe("function");
    expect(typeof services.viewCart.execute).toBe("function");
    expect(typeof services.checkout.execute).toBe("function");
    expect(typeof services.seedCatalog.execute).toBe("function");
  });

  test("wired listBooks reads from the provided Prisma client", async () => {
    await db.prisma.book.create({
      data: {
        id: "b-wired",
        title: "Wired",
        author: "A",
        priceCents: 100,
        stock: 1,
      },
    });
    const services = wire(db.prisma);
    const books = await services.listBooks.execute();
    expect(books.map((b) => b.id)).toEqual(["b-wired"]);
  });
});

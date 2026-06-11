import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { wire } from "./wire.ts";
import { dispatch } from "./dispatch.ts";

const url = process.env.DATABASE_URL ?? "file:./dev.db";
const cartId = process.env.BOOKSTORE_CART_ID ?? "default-cart";
const adapter = new PrismaLibSql({ url });
const prisma = new PrismaClient({ adapter });

try {
  const code = await dispatch(wire(prisma), { cartId }, process.argv.slice(2), {
    out: (s) => process.stdout.write(s),
    err: (s) => process.stderr.write(s),
  });
  await prisma.$disconnect();
  process.exit(code);
} catch (e) {
  process.stderr.write(`${(e as Error).message ?? e}\n`);
  await prisma.$disconnect();
  process.exit(1);
}

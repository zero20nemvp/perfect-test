import type { CartDto } from "../domain/dtos.ts";
import type { CartRepository } from "../domain/ports.ts";
import type { PrismaContext } from "./prisma_context.ts";

export class PrismaCartRepository implements CartRepository {
  constructor(private readonly ctx: PrismaContext) {}

  async load(cartId: string): Promise<CartDto> {
    const cart = await this.ctx.client().cart.findUnique({
      where: { id: cartId },
      include: { items: true },
    });
    if (!cart) {
      return { id: cartId, items: [] };
    }
    return {
      id: cart.id,
      items: cart.items.map((i: { bookId: string; qty: number }) => ({
        bookId: i.bookId,
        qty: i.qty,
      })),
    };
  }

  async save(cart: CartDto): Promise<void> {
    const c = this.ctx.client();
    await c.cart.upsert({
      where: { id: cart.id },
      update: {},
      create: { id: cart.id },
    });
    await c.cartItem.deleteMany({ where: { cartId: cart.id } });
    if (cart.items.length > 0) {
      await c.cartItem.createMany({
        data: cart.items.map((i) => ({
          cartId: cart.id,
          bookId: i.bookId,
          qty: i.qty,
        })),
      });
    }
  }

  async clear(cartId: string): Promise<void> {
    await this.ctx.client().cart.deleteMany({ where: { id: cartId } });
  }
}

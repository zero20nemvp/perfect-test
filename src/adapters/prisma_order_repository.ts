import type { OrderDto } from "../domain/dtos.ts";
import type { OrderRepository } from "../domain/ports.ts";
import type { PrismaContext } from "./prisma_context.ts";

export class PrismaOrderRepository implements OrderRepository {
  constructor(private readonly ctx: PrismaContext) {}

  async create(order: OrderDto): Promise<void> {
    await this.ctx.client().order.create({
      data: {
        id: order.id,
        cartId: order.cartId,
        totalCents: order.totalCents,
        createdAt: order.createdAt,
        lines: {
          create: order.lines.map((l) => ({
            bookId: l.bookId,
            qty: l.qty,
            unitPriceCents: l.unitPriceCents,
          })),
        },
      },
    });
  }

  async findById(id: string): Promise<OrderDto | null> {
    const row = await this.ctx.client().order.findUnique({
      where: { id },
      include: { lines: true },
    });
    if (!row) return null;
    return {
      id: row.id,
      cartId: row.cartId,
      totalCents: row.totalCents,
      createdAt: row.createdAt,
      lines: row.lines.map(
        (l: { bookId: string; qty: number; unitPriceCents: number }) => ({
          bookId: l.bookId,
          qty: l.qty,
          unitPriceCents: l.unitPriceCents,
        }),
      ),
    };
  }
}

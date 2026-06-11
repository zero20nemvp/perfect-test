import type { BookDto } from "../domain/dtos.ts";
import type {
  BookCatalogWriter,
  BookRepository,
} from "../domain/ports.ts";
import type { PrismaContext } from "./prisma_context.ts";

interface BookRow {
  id: string;
  title: string;
  author: string;
  priceCents: number;
  stock: number;
}

function toDto(row: BookRow): BookDto {
  return {
    id: row.id,
    title: row.title,
    author: row.author,
    priceCents: row.priceCents,
    stock: row.stock,
  };
}

export class PrismaBookRepository
  implements BookRepository, BookCatalogWriter
{
  constructor(private readonly ctx: PrismaContext) {}

  async upsertMany(books: BookDto[]): Promise<void> {
    const c = this.ctx.client();
    for (const b of books) {
      await c.book.upsert({
        where: { id: b.id },
        update: {
          title: b.title,
          author: b.author,
          priceCents: b.priceCents,
          stock: b.stock,
        },
        create: b,
      });
    }
  }

  async findAll(): Promise<BookDto[]> {
    const rows = await this.ctx.client().book.findMany({ orderBy: { id: "asc" } });
    return rows.map(toDto);
  }

  async findById(id: string): Promise<BookDto | null> {
    const row = await this.ctx.client().book.findUnique({ where: { id } });
    return row ? toDto(row) : null;
  }

  async decrementStock(id: string, qty: number): Promise<void> {
    const result = await this.ctx.client().book.updateMany({
      where: { id, stock: { gte: qty } },
      data: { stock: { decrement: qty } },
    });
    if (result.count === 0) {
      throw new Error(`cannot decrement stock for ${id} by ${qty}`);
    }
  }
}

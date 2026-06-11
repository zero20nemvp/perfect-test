import type { BookDto, CartDto, OrderDto, OrderLineDto } from "./dtos.ts";

export interface CreateOrderInput {
  id: string;
  cart: CartDto;
  booksById: Map<string, BookDto>;
  createdAt: Date;
}

export function createOrderFromCart(input: CreateOrderInput): OrderDto {
  const { id, cart, booksById, createdAt } = input;
  if (cart.items.length === 0) {
    throw new Error("cannot order an empty cart");
  }
  const lines: OrderLineDto[] = [];
  let totalCents = 0;
  for (const item of cart.items) {
    const book = booksById.get(item.bookId);
    if (!book) {
      throw new Error(`unknown book: ${item.bookId}`);
    }
    if (book.stock < item.qty) {
      throw new Error(
        `insufficient stock for ${item.bookId}: want ${item.qty}, have ${book.stock}`,
      );
    }
    lines.push({
      bookId: item.bookId,
      qty: item.qty,
      unitPriceCents: book.priceCents,
    });
    totalCents += book.priceCents * item.qty;
  }
  return { id, cartId: cart.id, totalCents, createdAt, lines };
}

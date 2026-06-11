import type { BookDto, CartDto } from "./dtos.ts";

export function addItem(cart: CartDto, bookId: string, qty: number): CartDto {
  if (qty < 1) {
    throw new Error("qty must be >= 1");
  }
  const existing = cart.items.find((i) => i.bookId === bookId);
  const items = existing
    ? cart.items.map((i) =>
        i.bookId === bookId ? { bookId, qty: i.qty + qty } : i,
      )
    : [...cart.items, { bookId, qty }];
  return { ...cart, items };
}

export function cartTotalCents(
  cart: CartDto,
  booksById: Map<string, BookDto>,
): number {
  let total = 0;
  for (const item of cart.items) {
    const book = booksById.get(item.bookId);
    if (!book) {
      throw new Error(`unknown book: ${item.bookId}`);
    }
    total += book.priceCents * item.qty;
  }
  return total;
}

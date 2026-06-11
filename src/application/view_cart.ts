import type { BookDto, CartDto } from "../domain/dtos.ts";
import type {
  BookRepository,
  CartRepository,
} from "../domain/ports.ts";
import { cartTotalCents } from "../domain/cart.ts";

export interface ViewCartInput {
  cartId: string;
}

export interface CartView {
  cart: CartDto;
  books: BookDto[];
  totalCents: number;
}

export interface ViewCart {
  execute(input: ViewCartInput): Promise<CartView>;
}

export class ViewCartService implements ViewCart {
  constructor(
    private readonly books: BookRepository,
    private readonly carts: CartRepository,
  ) {}

  async execute(input: ViewCartInput): Promise<CartView> {
    const cart = await this.carts.load(input.cartId);
    const books: BookDto[] = [];
    const byId = new Map<string, BookDto>();
    for (const item of cart.items) {
      const book = await this.books.findById(item.bookId);
      if (!book) {
        throw new Error(`unknown book: ${item.bookId}`);
      }
      books.push(book);
      byId.set(book.id, book);
    }
    return { cart, books, totalCents: cartTotalCents(cart, byId) };
  }
}

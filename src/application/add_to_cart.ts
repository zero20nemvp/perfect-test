import type { CartDto } from "../domain/dtos.ts";
import type {
  BookRepository,
  CartRepository,
} from "../domain/ports.ts";
import { addItem } from "../domain/cart.ts";

export interface AddToCartInput {
  cartId: string;
  bookId: string;
  qty: number;
}

export interface AddToCart {
  execute(input: AddToCartInput): Promise<CartDto>;
}

export class AddToCartService implements AddToCart {
  constructor(
    private readonly books: BookRepository,
    private readonly carts: CartRepository,
  ) {}

  async execute(input: AddToCartInput): Promise<CartDto> {
    const book = await this.books.findById(input.bookId);
    if (!book) {
      throw new Error(`unknown book: ${input.bookId}`);
    }
    const cart = await this.carts.load(input.cartId);
    const next = addItem(cart, input.bookId, input.qty);
    const requested = next.items.find((i) => i.bookId === input.bookId)!.qty;
    if (requested > book.stock) {
      throw new Error(
        `insufficient stock for ${input.bookId}: want ${requested}, have ${book.stock}`,
      );
    }
    await this.carts.save(next);
    return next;
  }
}

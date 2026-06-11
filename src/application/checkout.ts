import type { BookDto, OrderDto } from "../domain/dtos.ts";
import type {
  BookRepository,
  CartRepository,
  OrderRepository,
  UnitOfWork,
  Clock,
  IdGenerator,
} from "../domain/ports.ts";
import { createOrderFromCart } from "../domain/order.ts";

export interface CheckoutInput {
  cartId: string;
}

export interface Checkout {
  execute(input: CheckoutInput): Promise<OrderDto>;
}

export class CheckoutService implements Checkout {
  constructor(
    private readonly books: BookRepository,
    private readonly carts: CartRepository,
    private readonly orders: OrderRepository,
    private readonly uow: UnitOfWork,
    private readonly clock: Clock,
    private readonly ids: IdGenerator,
  ) {}

  async execute(input: CheckoutInput): Promise<OrderDto> {
    const cart = await this.carts.load(input.cartId);
    const booksById = new Map<string, BookDto>();
    for (const item of cart.items) {
      const book = await this.books.findById(item.bookId);
      if (!book) {
        throw new Error(`unknown book: ${item.bookId}`);
      }
      booksById.set(book.id, book);
    }
    const order = createOrderFromCart({
      id: this.ids.newId(),
      cart,
      booksById,
      createdAt: this.clock.now(),
    });
    return this.uow.withTransaction(async () => {
      await this.orders.create(order);
      for (const line of order.lines) {
        await this.books.decrementStock(line.bookId, line.qty);
      }
      await this.carts.clear(cart.id);
      return order;
    });
  }
}

import type { BookDto, CartDto, OrderDto } from "./dtos.ts";

export interface BookRepository {
  findAll(): Promise<BookDto[]>;
  findById(id: string): Promise<BookDto | null>;
  decrementStock(id: string, qty: number): Promise<void>;
}

export interface BookCatalogWriter {
  upsertMany(books: BookDto[]): Promise<void>;
}

export interface CartRepository {
  load(cartId: string): Promise<CartDto>;
  save(cart: CartDto): Promise<void>;
  clear(cartId: string): Promise<void>;
}

export interface OrderRepository {
  create(order: OrderDto): Promise<void>;
  findById(id: string): Promise<OrderDto | null>;
}

export interface UnitOfWork {
  withTransaction<T>(work: () => Promise<T>): Promise<T>;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  newId(): string;
}

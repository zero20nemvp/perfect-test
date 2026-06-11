import type { BookDto } from "../domain/dtos.ts";
import type { BookRepository } from "../domain/ports.ts";

export interface ListBooks {
  execute(): Promise<BookDto[]>;
}

export class ListBooksService implements ListBooks {
  constructor(private readonly books: BookRepository) {}

  async execute(): Promise<BookDto[]> {
    return this.books.findAll();
  }
}

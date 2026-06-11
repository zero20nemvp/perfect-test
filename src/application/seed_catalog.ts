import type { BookDto } from "../domain/dtos.ts";
import type { BookCatalogWriter } from "../domain/ports.ts";

export interface SeedCatalogInput {
  books: BookDto[];
}

export interface SeedCatalogResult {
  count: number;
}

export interface SeedCatalog {
  execute(input: SeedCatalogInput): Promise<SeedCatalogResult>;
}

export class SeedCatalogService implements SeedCatalog {
  constructor(private readonly writer: BookCatalogWriter) {}

  async execute(input: SeedCatalogInput): Promise<SeedCatalogResult> {
    await this.writer.upsertMany(input.books);
    return { count: input.books.length };
  }
}

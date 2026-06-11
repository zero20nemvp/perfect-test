import type { IdGenerator } from "../domain/ports.ts";

export class CryptoIdGenerator implements IdGenerator {
  // Explicit empty constructor: Bun's coverage counts the implicit one as an unhit function.
  constructor() {}
  newId(): string {
    return crypto.randomUUID();
  }
}

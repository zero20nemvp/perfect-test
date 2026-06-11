import type { Clock } from "../domain/ports.ts";

export class SystemClock implements Clock {
  // Explicit empty constructor: Bun's coverage counts the implicit one as an unhit function.
  constructor() {}
  now(): Date {
    return new Date();
  }
}

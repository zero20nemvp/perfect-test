import type { PrismaClient } from "@prisma/client";
import type { UnitOfWork } from "../domain/ports.ts";
import type { PrismaContext } from "./prisma_context.ts";

export class PrismaUnitOfWork implements UnitOfWork {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ctx: PrismaContext,
  ) {}

  async withTransaction<T>(work: () => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) => this.ctx.run(tx, work));
  }
}

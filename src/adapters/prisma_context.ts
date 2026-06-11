import type { PrismaClient, Prisma } from "@prisma/client";
import { AsyncLocalStorage } from "node:async_hooks";

export type PrismaTxOrRoot =
  | PrismaClient
  | Omit<PrismaClient, "$transaction" | "$connect" | "$disconnect">
  | Prisma.TransactionClient;

export class PrismaContext {
  private readonly als = new AsyncLocalStorage<PrismaTxOrRoot>();
  constructor(private readonly root: PrismaClient) {}

  client(): PrismaTxOrRoot {
    return this.als.getStore() ?? this.root;
  }

  run<T>(client: PrismaTxOrRoot, fn: () => Promise<T>): Promise<T> {
    return this.als.run(client, fn);
  }
}

import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";

const REPO_ROOT = join(import.meta.dir, "..", "..");
const CLI_ENTRY = join(REPO_ROOT, "src", "cli", "main.ts");
const MIGRATIONS_DIR = join(REPO_ROOT, "prisma", "migrations");

function loadMigrationsSql(): string {
  return readdirSync(MIGRATIONS_DIR)
    .filter((f) => f !== "migration_lock.toml")
    .sort()
    .map((folder) =>
      readFileSync(join(MIGRATIONS_DIR, folder, "migration.sql"), "utf8"),
    )
    .join("\n");
}

export interface CliResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface CliHarness {
  databaseUrl: string;
  seedBooks: (
    books: Array<{
      id: string;
      title: string;
      author: string;
      priceCents: number;
      stock: number;
    }>,
  ) => Promise<void>;
  countBooks: () => Promise<number>;
  bookStock: (id: string) => Promise<number | undefined>;
  countOrders: () => Promise<number>;
  run: (...args: string[]) => Promise<CliResult>;
  close: () => Promise<void>;
}

export async function makeCli(): Promise<CliHarness> {
  const dir = mkdtempSync(join(tmpdir(), "perfect-test-cli-"));
  const dbPath = join(dir, "test.db");
  const databaseUrl = `file:${dbPath}`;
  const setupPrisma = new PrismaClient({
    adapter: new PrismaLibSql({ url: databaseUrl }),
  });
  for (const stmt of loadMigrationsSql()
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)) {
    await setupPrisma.$executeRawUnsafe(stmt);
  }

  return {
    databaseUrl,
    seedBooks: async (books) => {
      await setupPrisma.book.createMany({ data: books });
    },
    countBooks: () => setupPrisma.book.count(),
    bookStock: async (id) =>
      (await setupPrisma.book.findUnique({ where: { id } }))?.stock,
    countOrders: () => setupPrisma.order.count(),
    run: async (...args) => {
      const proc = Bun.spawn(["bun", "run", CLI_ENTRY, ...args], {
        cwd: REPO_ROOT,
        env: { ...process.env, DATABASE_URL: databaseUrl },
        stdout: "pipe",
        stderr: "pipe",
      });
      const [stdout, stderr] = await Promise.all([
        new Response(proc.stdout).text(),
        new Response(proc.stderr).text(),
      ]);
      const exitCode = await proc.exited;
      return { stdout, stderr, exitCode };
    },
    close: async () => {
      await setupPrisma.$disconnect();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

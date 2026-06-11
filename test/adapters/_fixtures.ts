import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { readFileSync, readdirSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

const MIGRATIONS_DIR = join(import.meta.dir, "..", "..", "prisma", "migrations");

let cachedSql: string | null = null;
function loadMigrationsSql(): string {
  if (cachedSql !== null) return cachedSql;
  const folders = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f !== "migration_lock.toml")
    .sort();
  cachedSql = folders
    .map((folder) =>
      readFileSync(join(MIGRATIONS_DIR, folder, "migration.sql"), "utf8"),
    )
    .join("\n");
  return cachedSql;
}

export interface TestDb {
  prisma: PrismaClient;
  close: () => Promise<void>;
}

export async function freshDb(): Promise<TestDb> {
  const dir = mkdtempSync(join(tmpdir(), "perfect-test-"));
  const url = `file:${join(dir, "test.db")}`;
  const adapter = new PrismaLibSql({ url });
  const prisma = new PrismaClient({ adapter });
  for (const stmt of loadMigrationsSql()
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)) {
    await prisma.$executeRawUnsafe(stmt);
  }
  return {
    prisma,
    close: async () => {
      await prisma.$disconnect();
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

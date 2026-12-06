
import { PrismaClient } from "@/generated/prisma/client";
import { resolve } from "node:path";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const databaseUrl = process.env.DATABASE_URL ?? "file:./dev.db";

const resolvedDatabaseUrl =
  databaseUrl === "file:./dev.db"
    ? `file:${resolve(process.cwd(), "prisma", "dev.db").replace(/\\/g, "/")}`
    : databaseUrl;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: resolvedDatabaseUrl,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

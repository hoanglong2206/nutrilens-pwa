import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  __nutrilensPrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.__nutrilensPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__nutrilensPrisma = prisma;
}

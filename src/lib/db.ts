import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "./env";

const cache = globalThis as unknown as { prisma?: PrismaClient };

export function getDb(): PrismaClient {
  cache.prisma ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: getEnv().DATABASE_URL }) });
  return cache.prisma;
}

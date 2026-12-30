import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export type Db = Prisma.TransactionClient | typeof prisma;

const TOURNAMENT_LOCK = 20260001;

/**
 * Runs an admin write after any other one has finished, so its checks and its
 * writes see the same data. Needs the default READ COMMITTED isolation: each
 * query after the lock must see what the previous write committed.
 */
export function adminWrite<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${TOURNAMENT_LOCK}::bigint)`;
    return work(tx);
  }, { maxWait: 10_000, timeout: 20_000 });
}

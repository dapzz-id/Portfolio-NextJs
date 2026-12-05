import "server-only";
import { Pool } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  pgPool?: Pool;
  drizzleDb?: NodePgDatabase<typeof schema>;
};

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }

  return new Pool({
    connectionString,
    // Optimized for 4 GB RAM VPS with max-old-space-size=512
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    allowExitOnIdle: false,
  });
}

export function getDb(): NodePgDatabase<typeof schema> {
  if (!globalForDb.drizzleDb) {
    const pool = globalForDb.pgPool ?? createPool();
    if (process.env.NODE_ENV !== "production") {
      globalForDb.pgPool = pool;
    }
    globalForDb.drizzleDb = drizzle(pool, { schema });
  }
  return globalForDb.drizzleDb;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

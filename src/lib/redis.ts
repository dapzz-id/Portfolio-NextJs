import "server-only";
import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redisClient?: Redis | null;
  devMemoryStore?: Map<string, { value: number | string; expiresAt: number }>;
};

function getDevMemoryStore() {
  if (!globalForRedis.devMemoryStore) {
    globalForRedis.devMemoryStore = new Map();
  }
  return globalForRedis.devMemoryStore;
}

export function getRedisClient(): Redis | null {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (!redisUrl) {
    return null;
  }

  if (globalForRedis.redisClient === undefined) {
    const client = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      connectTimeout: 3_000,
      commandTimeout: 2_500,
      lazyConnect: true,
      enableOfflineQueue: false,
    });

    client.on("error", () => {
      // Handled per-operation with fail-closed security semantics
    });

    globalForRedis.redisClient = client;
  }

  return globalForRedis.redisClient ?? null;
}

const RATE_LIMIT_LUA = `
local current = redis.call("INCR", KEYS[1])
if current == 1 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
end
local ttl = redis.call("TTL", KEYS[1])
if ttl < 0 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[1]))
  ttl = tonumber(ARGV[1])
end
return { current, ttl }
`;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function checkRateLimit(params: {
  namespace: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
  failClosed?: boolean;
}): Promise<RateLimitResult> {
  const { namespace, identifier, limit, windowSeconds, failClosed = true } = params;
  const safeKey = `rl:${namespace}:${identifier.slice(0, 128)}`;
  const redis = getRedisClient();

  if (redis) {
    try {
      if (redis.status === "wait") {
        await redis.connect();
      }
      const raw = (await redis.eval(RATE_LIMIT_LUA, 1, safeKey, String(windowSeconds))) as [
        number,
        number,
      ];
      const count = Number(raw[0] ?? 1);
      const ttl = Math.max(1, Number(raw[1] ?? windowSeconds));
      return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
        retryAfterSeconds: ttl,
      };
    } catch {
      if (process.env.NODE_ENV === "production" && failClosed) {
        return { allowed: false, remaining: 0, retryAfterSeconds: windowSeconds };
      }
    }
  } else if (process.env.NODE_ENV === "production" && failClosed) {
    return { allowed: false, remaining: 0, retryAfterSeconds: windowSeconds };
  }

  // Non-production local development fallback only
  const store = getDevMemoryStore();
  const now = Date.now();
  const existing = store.get(safeKey);
  if (!existing || existing.expiresAt <= now) {
    store.set(safeKey, { value: 1, expiresAt: now + windowSeconds * 1000 });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: windowSeconds };
  }
  const nextVal = Number(existing.value) + 1;
  existing.value = nextVal;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
  return {
    allowed: nextVal <= limit,
    remaining: Math.max(0, limit - nextVal),
    retryAfterSeconds,
  };
}

/**
 * Atomic Single-Use Replay Lock (SET key "1" EX ttl NX).
 * Always fails closed in production if Redis is unavailable.
 */
export async function acquireSingleUseLock(key: string, ttlSeconds: number): Promise<boolean> {
  const fullKey = `lock:${key.slice(0, 180)}`;
  const redis = getRedisClient();

  if (redis) {
    try {
      if (redis.status === "wait") {
        await redis.connect();
      }
      const res = await redis.set(fullKey, "1", "EX", ttlSeconds, "NX");
      return res === "OK";
    } catch {
      return false;
    }
  }

  if (process.env.NODE_ENV === "production") {
    return false;
  }

  const store = getDevMemoryStore();
  const now = Date.now();
  const existing = store.get(fullKey);
  if (existing && existing.expiresAt > now) {
    return false;
  }
  store.set(fullKey, { value: "1", expiresAt: now + ttlSeconds * 1000 });
  return true;
}

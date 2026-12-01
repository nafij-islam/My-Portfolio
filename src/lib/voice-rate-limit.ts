import type { NextRequest } from "next/server";

const IP_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_IP_WINDOW = 5;
const BURST_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_MINUTE = 2;
const DEFAULT_DAILY_LIMIT = 100;

interface MemoryState {
  ipHits: Map<string, number[]>;
  dailyDate: string;
  dailyCount: number;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __voiceRateLimitState?: MemoryState;
};

function getUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getMemoryState(): MemoryState {
  const today = getUtcDateKey();
  if (!globalForRateLimit.__voiceRateLimitState) {
    globalForRateLimit.__voiceRateLimitState = {
      ipHits: new Map<string, number[]>(),
      dailyDate: today,
      dailyCount: 0,
    };
  }
  const state = globalForRateLimit.__voiceRateLimitState;
  if (state.dailyDate !== today) {
    state.dailyDate = today;
    state.dailyCount = 0;
  }
  return state;
}

function getDailyLimit(): number {
  const parsed = Number(process.env.VOICE_DAILY_LIMIT);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : DEFAULT_DAILY_LIMIT;
}

/**
 * Extracts a client IP address from common proxy/serverless headers.
 */
export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "unknown";
}

/**
 * Verifies that the request originates from an allowed origin (same host or configured list).
 */
export function isAllowedOrigin(req: NextRequest): boolean {
  const originHeader = req.headers.get("origin");
  const refererHeader = req.headers.get("referer");
  const candidateOrigin = (() => {
    if (originHeader) return originHeader;
    if (refererHeader) {
      try {
        return new URL(refererHeader).origin;
      } catch {
        return null;
      }
    }
    return null;
  })();

  if (!candidateOrigin) {
    return false;
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(candidateOrigin);
  } catch {
    return false;
  }

  const configured = process.env.VOICE_ALLOWED_ORIGINS
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (configured && configured.length > 0) {
    if (configured.includes(parsedOrigin.origin)) {
      return true;
    }
  }

  const host =
    req.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    req.headers.get("host")?.trim();

  if (host && parsedOrigin.host === host) {
    return true;
  }

  if (
    process.env.NODE_ENV !== "production" &&
    (parsedOrigin.hostname === "localhost" || parsedOrigin.hostname === "127.0.0.1")
  ) {
    return true;
  }

  return false;
}

export interface RateLimitResult {
  allowed: boolean;
  reason?: "ip_rate_limit" | "daily_quota";
  retryAfterSeconds?: number;
  mode: "upstash" | "memory";
}

async function runUpstashPipeline(
  url: string,
  token: string,
  commands: (string | number)[][]
): Promise<unknown[]> {
  const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Upstash Redis error: ${res.status}`);
  }

  const payload = (await res.json()) as Array<{ result?: unknown; error?: string }>;
  return payload.map((item) => {
    if (item.error) throw new Error(item.error);
    return item.result;
  });
}

async function checkWithUpstash(
  ip: string,
  dailyLimit: number,
  url: string,
  token: string
): Promise<RateLimitResult> {
  const dateKey = getUtcDateKey();
  const dailyKey = `voice:daily:${dateKey}`;
  const burstKey = `voice:ip:1m:${ip}`;
  const windowKey = `voice:ip:10m:${ip}`;

  const [dailyCountRaw, burstCountRaw, windowCountRaw] = await runUpstashPipeline(
    url,
    token,
    [
      ["INCR", dailyKey],
      ["INCR", burstKey],
      ["INCR", windowKey],
    ]
  );

  const dailyCount = Number(dailyCountRaw);
  const burstCount = Number(burstCountRaw);
  const windowCount = Number(windowCountRaw);

  // Set TTLs when keys are newly created
  const ttlCommands: (string | number)[][] = [];
  if (dailyCount === 1) ttlCommands.push(["EXPIRE", dailyKey, 86400]);
  if (burstCount === 1) ttlCommands.push(["EXPIRE", burstKey, 60]);
  if (windowCount === 1) ttlCommands.push(["EXPIRE", windowKey, 600]);
  if (ttlCommands.length > 0) {
    await runUpstashPipeline(url, token, ttlCommands);
  }

  if (dailyCount > dailyLimit) {
    await runUpstashPipeline(url, token, [
      ["DECR", dailyKey],
      ["DECR", burstKey],
      ["DECR", windowKey],
    ]);
    return {
      allowed: false,
      reason: "daily_quota",
      retryAfterSeconds: 3600,
      mode: "upstash",
    };
  }

  if (burstCount > MAX_REQUESTS_PER_MINUTE || windowCount > MAX_REQUESTS_PER_IP_WINDOW) {
    await runUpstashPipeline(url, token, [["DECR", dailyKey]]);
    return {
      allowed: false,
      reason: "ip_rate_limit",
      retryAfterSeconds: burstCount > MAX_REQUESTS_PER_MINUTE ? 60 : 600,
      mode: "upstash",
    };
  }

  return { allowed: true, mode: "upstash" };
}

function checkWithMemory(ip: string, dailyLimit: number): RateLimitResult {
  const now = Date.now();
  const state = getMemoryState();

  if (state.dailyCount >= dailyLimit) {
    return {
      allowed: false,
      reason: "daily_quota",
      retryAfterSeconds: 3600,
      mode: "memory",
    };
  }

  const hits = (state.ipHits.get(ip) ?? []).filter(
    (ts) => now - ts < IP_WINDOW_MS
  );
  const recentMinuteHits = hits.filter((ts) => now - ts < BURST_WINDOW_MS);

  if (
    recentMinuteHits.length >= MAX_REQUESTS_PER_MINUTE ||
    hits.length >= MAX_REQUESTS_PER_IP_WINDOW
  ) {
    state.ipHits.set(ip, hits);
    const oldest =
      recentMinuteHits.length >= MAX_REQUESTS_PER_MINUTE
        ? recentMinuteHits[0]
        : hits[0];
    const windowDuration =
      recentMinuteHits.length >= MAX_REQUESTS_PER_MINUTE
        ? BURST_WINDOW_MS
        : IP_WINDOW_MS;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowDuration - now) / 1000)
    );
    return {
      allowed: false,
      reason: "ip_rate_limit",
      retryAfterSeconds,
      mode: "memory",
    };
  }

  hits.push(now);
  state.ipHits.set(ip, hits);
  state.dailyCount += 1;

  // Prune stale IP entries periodically to prevent unbounded memory growth
  if (state.ipHits.size > 500) {
    state.ipHits.forEach((timestamps, key) => {
      if (timestamps.every((ts) => now - ts >= IP_WINDOW_MS)) {
        state.ipHits.delete(key);
      }
    });
  }

  return { allowed: true, mode: "memory" };
}

/**
 * Enforces per-IP rate limiting and a global daily session cap.
 * Uses Upstash Redis REST when configured, otherwise falls back to per-instance memory.
 */
export async function checkVoiceRateLimit(
  req: NextRequest
): Promise<RateLimitResult> {
  const ip = getClientIp(req);
  const dailyLimit = getDailyLimit();
  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    try {
      return await checkWithUpstash(ip, dailyLimit, upstashUrl, upstashToken);
    } catch (err) {
      console.warn("Upstash rate limit check failed, falling back to memory:", err);
    }
  }

  return checkWithMemory(ip, dailyLimit);
}

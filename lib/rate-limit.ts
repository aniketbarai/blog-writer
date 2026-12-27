import { ApiError } from "@/lib/api-error";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

export function checkRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, retryAfter: Math.ceil(windowMs / 1000) };
  }
  current.count += 1;
  const success = current.count <= limit;
  return { success, remaining: Math.max(0, limit - current.count), retryAfter: Math.ceil((current.resetAt - now) / 1000) };
}

export function assertRateLimit(key: string, limit: number, windowMs: number) {
  const result = checkRateLimit(key, limit, windowMs);
  if (!result.success) throw new ApiError(429, "Rate limit exceeded. Please try again shortly.", "RATE_LIMIT_EXCEEDED", { retryAfter: result.retryAfter });
}

// Intended for short-lived serverless instances; durable job state lives in MongoDB.
export function rateLimitStats() {
  return { trackedBuckets: buckets.size };
}

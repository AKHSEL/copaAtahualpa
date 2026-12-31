const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60_000;
const MAX_CLIENTS = 5_000;

const failures = new Map<string, { count: number; until: number }>();

/**
 * Slows down password guessing. Counts live in the memory of each server
 * instance, so this is a brake, not a guarantee: keep the password long.
 */
export function isBlocked(client: string, now = Date.now()): boolean {
  const entry = failures.get(client);
  if (!entry) return false;
  if (entry.until <= now) {
    failures.delete(client);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordFailure(client: string, now = Date.now()): void {
  if (failures.size >= MAX_CLIENTS) for (const [key, entry] of failures) if (entry.until <= now) failures.delete(key);
  // Full of active entries: drop the oldest instead of growing without limit.
  if (failures.size >= MAX_CLIENTS) failures.delete(failures.keys().next().value!);
  const entry = failures.get(client);
  if (entry && entry.until > now) entry.count++;
  else failures.set(client, { count: 1, until: now + WINDOW_MS });
}

export function clearFailures(client: string): void {
  failures.delete(client);
}

/** The last address was added by the nearest proxy; earlier ones can be forged by the visitor. */
export function clientAddress(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
}

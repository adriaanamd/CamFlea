export const SIGNALS_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 500;

type CacheEntry = { at: number; value: unknown };

const signalsCache = new Map<string, CacheEntry>();

export function clearSignalsCache() {
  signalsCache.clear();
}

/**
 * Caches slowly changing recommendation signals briefly per viewer within a
 * single Edge Function instance.
 */
export async function getCachedSignals<T>(
  key: string,
  loader: () => Promise<T>,
  options: { now?: number; ttlMs?: number } = {},
): Promise<T> {
  const now = options.now ?? Date.now();
  const ttlMs = options.ttlMs ?? SIGNALS_TTL_MS;
  const hit = signalsCache.get(key);
  if (hit && now - hit.at < ttlMs) return hit.value as T;

  const value = await loader();
  if (signalsCache.size > MAX_CACHE_ENTRIES) signalsCache.clear();
  signalsCache.set(key, { at: now, value });
  return value;
}

export const SIGNALS_TTL_MS = 30_000;
export const MAX_CACHE_ENTRIES = 500;

type CacheEntry = { at: number; value: unknown };

const signalsCache = new Map<string, CacheEntry>();

export function clearSignalsCache() {
  signalsCache.clear();
}

/**
 * Caches slowly changing recommendation signals briefly per viewer within a
 * single Edge Function instance, evicting the oldest entry when at capacity.
 */
export async function getCachedSignals<T>(
  key: string,
  loader: () => Promise<T>,
  options: { now?: number; ttlMs?: number; maxEntries?: number } = {},
): Promise<T> {
  const now = options.now ?? Date.now();
  const ttlMs = options.ttlMs ?? SIGNALS_TTL_MS;
  const maxEntries = options.maxEntries ?? MAX_CACHE_ENTRIES;
  const hit = signalsCache.get(key);
  if (hit && now - hit.at < ttlMs) return hit.value as T;

  const value = await loader();
  if (signalsCache.has(key)) {
    signalsCache.delete(key);
  } else if (signalsCache.size >= maxEntries) {
    const oldestKey = signalsCache.keys().next().value;
    if (oldestKey !== undefined) signalsCache.delete(oldestKey);
  }
  signalsCache.set(key, { at: now, value });
  return value;
}

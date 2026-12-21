import { assertEqual } from "../../_testing/assertions.ts";
import { clearSignalsCache, getCachedSignals, MAX_CACHE_ENTRIES } from "./signals-cache.ts";

Deno.test("signals cache returns cached value within TTL and refreshes after expiry", async () => {
  clearSignalsCache();
  let calls = 0;
  const loader = () => Promise.resolve({ count: ++calls });

  const first = await getCachedSignals("u1", loader, { now: 1000, ttlMs: 30_000 });
  const second = await getCachedSignals("u1", loader, { now: 20_000, ttlMs: 30_000 });
  const third = await getCachedSignals("u1", loader, { now: 35_000, ttlMs: 30_000 });

  assertEqual(first.count, 1);
  assertEqual(second.count, 1);
  assertEqual(third.count, 2);
});

Deno.test("signals cache evicts only the oldest entry when exceeding max capacity", async () => {
  clearSignalsCache();
  for (let i = 0; i < MAX_CACHE_ENTRIES; i++) {
    await getCachedSignals(`k-${i}`, () => Promise.resolve(i), { now: 1000, ttlMs: 30_000 });
  }
  await getCachedSignals("k-new", () => Promise.resolve(999), { now: 1000, ttlMs: 30_000 });

  let newestReloaded = false;
  const newestValue = await getCachedSignals(
    `k-${MAX_CACHE_ENTRIES - 1}`,
    () => {
      newestReloaded = true;
      return Promise.resolve(-1);
    },
    { now: 2000, ttlMs: 30_000 },
  );
  assertEqual(newestReloaded, false);
  assertEqual(newestValue, MAX_CACHE_ENTRIES - 1);

  let oldestReloaded = false;
  await getCachedSignals(
    "k-0",
    () => {
      oldestReloaded = true;
      return Promise.resolve(-1);
    },
    { now: 2000, ttlMs: 30_000 },
  );
  assertEqual(oldestReloaded, true);
});

import { assertEqual, assertThrows } from "../_testing/assertions.ts";
import { TEST_JPEG_BYTES, TEST_PNG_BYTES, TEST_WEBP_BYTES } from "../_testing/mock-db.ts";
import {
  assertSafeStoragePath,
  detectImageExtension,
  isSafeStoragePath,
  isUuid,
  parsePositiveFutureIsoDate,
  requireUuid,
} from "./media.ts";

Deno.test("detectImageExtension verifies JPEG, PNG, and WebP magic bytes and MIME", async () => {
  assertEqual(
    await detectImageExtension(new File([TEST_JPEG_BYTES], "a.jpg", { type: "image/jpeg" })),
    "jpg",
  );
  assertEqual(
    await detectImageExtension(new File([TEST_PNG_BYTES], "b.png", { type: "image/png" })),
    "png",
  );
  assertEqual(
    await detectImageExtension(new File([TEST_WEBP_BYTES], "c.webp", { type: "image/webp" })),
    "webp",
  );
  assertEqual(
    await detectImageExtension(new File(["not-webp"], "d.webp", { type: "image/webp" })),
    null,
  );
  assertEqual(
    await detectImageExtension(new File([TEST_JPEG_BYTES], "e.png", { type: "image/png" })),
    null,
  );
});

Deno.test("isSafeStoragePath rejects traversal, backslashes, and foreign prefixes", () => {
  assertEqual(isSafeStoragePath("user-1/listing-1/photo.jpg", "user-1/"), true);
  assertEqual(isSafeStoragePath("user-1/../user-2/photo.jpg", "user-1/"), false);
  assertEqual(isSafeStoragePath("user-1/a\\b.jpg", "user-1/"), false);
  assertEqual(isSafeStoragePath("user-1//photo.jpg", "user-1/"), false);
  assertEqual(isSafeStoragePath("user-2/photo.jpg", "user-1/"), false);
  assertThrows(
    () => assertSafeStoragePath("user-1/../evil.jpg", "user-1/"),
    "Invalid storage path.",
  );
});

Deno.test("isUuid and requireUuid reject malformed UUIDs including 36 hyphens", () => {
  assertEqual(isUuid("00000000-0000-4000-8000-000000000001"), true);
  assertEqual(isUuid("-".repeat(36)), false);
  assertEqual(isUuid("not-a-uuid"), false);
  assertThrows(() => requireUuid("-".repeat(36), "listingId"), "Invalid listingId.");
});

Deno.test("parsePositiveFutureIsoDate rejects NaN and past timestamps", () => {
  const now = Date.parse("2026-12-21T00:00:00Z");
  assertEqual(parsePositiveFutureIsoDate("2026-12-22T00:00:00Z", now), "2026-12-22T00:00:00Z");
  assertThrows(
    () => parsePositiveFutureIsoDate("not-a-date", now),
    "Invalid restriction expiration.",
  );
  assertThrows(
    () => parsePositiveFutureIsoDate("2026-12-20T00:00:00Z", now),
    "Restriction expiration must be in the future.",
  );
});

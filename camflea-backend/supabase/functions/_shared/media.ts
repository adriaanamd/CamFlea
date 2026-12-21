import { ApiError } from "./http.ts";

export type ImageExtension = "jpg" | "png" | "webp";

export const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function requireUuid(value: string, fieldName: string): string {
  if (!isUuid(value)) throw new ApiError(`Invalid ${fieldName}.`);
  return value;
}

export function parsePositiveFutureIsoDate(raw: string, nowMs = Date.now()): string {
  const timestamp = new Date(raw).getTime();
  if (!Number.isFinite(timestamp)) {
    throw new ApiError("Invalid restriction expiration.");
  }
  if (timestamp <= nowMs) {
    throw new ApiError("Restriction expiration must be in the future.");
  }
  return raw;
}

/** Verifies magic bytes match the declared image MIME type and returns the safe extension. */
export async function detectImageExtension(file: File): Promise<ImageExtension | null> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "image/jpeg") {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      ? "jpg"
      : null;
  }
  if (file.type === "image/png") {
    return bytes.length >= 8 && PNG_MAGIC.every((byte, idx) => bytes[idx] === byte)
      ? "png"
      : null;
  }
  if (file.type === "image/webp") {
    const decoder = new TextDecoder();
    return bytes.length >= 12 &&
        decoder.decode(bytes.slice(0, 4)) === "RIFF" &&
        decoder.decode(bytes.slice(8, 12)) === "WEBP"
      ? "webp"
      : null;
  }
  return null;
}

/** Checks that a storage object key stays strictly within the required prefix with no traversal. */
export function isSafeStoragePath(path: string, requiredPrefix: string): boolean {
  if (!path || !path.startsWith(requiredPrefix)) return false;
  if (path.includes("\\") || path.includes("\0")) return false;
  const segments = path.split("/");
  return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..");
}

export function assertSafeStoragePath(path: string, requiredPrefix: string): string {
  if (!isSafeStoragePath(path, requiredPrefix)) {
    throw new ApiError("Invalid storage path.");
  }
  return path;
}

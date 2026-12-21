export type DbResult<T = unknown> = { data: T; error: { message: string } | null; count?: number };

export type MockQueryResult = DbResult<unknown> | Promise<DbResult<unknown>>;

export function createQueryChain(result: MockQueryResult) {
  const resolved = () => Promise.resolve(result);
  const chain: Record<string, unknown> = {
    select: () => chain,
    eq: () => chain,
    in: () => chain,
    order: () => chain,
    limit: () => chain,
    range: () => chain,
    or: () => chain,
    insert: () => chain,
    update: () => chain,
    delete: () => chain,
    single: resolved,
    maybeSingle: resolved,
    then: (
      onFulfilled?: (value: DbResult<unknown>) => unknown,
      onRejected?: (reason: unknown) => unknown,
    ) => resolved().then(onFulfilled, onRejected),
  };
  return chain;
}

export function createMockAuthContext(
  db: Record<string, unknown>,
  options: {
    user?: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null;
    mfaRequired?: boolean;
    mfaVerified?: boolean;
  } = {},
) {
  return {
    db,
    user: options.user === undefined
      ? { id: "00000000-0000-4000-8000-000000000001" }
      : options.user,
    mfaRequired: options.mfaRequired ?? false,
    mfaVerified: options.mfaVerified ?? false,
  } as never;
}

export function jsonRequest(
  url: string,
  body?: unknown,
  options: { method?: string; headers?: Record<string, string> } = {},
): Request {
  const method = options.method ?? (body === undefined ? "GET" : "POST");
  return new Request(url, {
    method,
    headers: {
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...options.headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

export const TEST_JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
export const TEST_PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
export const TEST_WEBP_BYTES = new Uint8Array([
  0x52,
  0x49,
  0x46,
  0x46,
  0x00,
  0x00,
  0x00,
  0x00,
  0x57,
  0x45,
  0x42,
  0x50,
]);

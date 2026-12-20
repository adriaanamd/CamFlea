export function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

export type SupabaseFetchOptions = {
  publicUrl?: string;
  serverUrl?: string;
};

/**
 * Shared fetch wrapper for Supabase clients that handles opaque API keys
 * and optional server-side runtime URL rewriting.
 */
export function createSupabaseFetch(
  supabaseKey: string,
  options: SupabaseFetchOptions = {},
): typeof fetch {
  const publicUrl = options.publicUrl?.replace(/\/+$/, "");
  const serverUrl = options.serverUrl?.replace(/\/+$/, "");

  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);
    if (publicUrl && serverUrl) {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith(`${publicUrl}/`)) {
        const target = serverUrl + url.slice(publicUrl.length);
        const request =
          typeof input === "string" || input instanceof URL ? target : new Request(target, input);
        return fetch(request, { ...init, headers });
      }
    }
    return fetch(input, { ...init, headers });
  };
}

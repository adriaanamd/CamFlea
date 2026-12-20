import { supabase } from "@/integrations/supabase/client";

let camfleaMfaToken: string | null = null;

function isBrowserEnvironment(): boolean {
  return typeof window !== "undefined";
}

/** Sets the browser-scoped email MFA verification token. Ignored during SSR. */
export function setCamfleaMfaToken(token: string | null): void {
  if (!isBrowserEnvironment()) return;
  camfleaMfaToken = token;
}

/** Returns the browser-scoped email MFA verification token, or null during SSR. */
export function getCamfleaMfaToken(): string | null {
  if (!isBrowserEnvironment()) return null;
  return camfleaMfaToken;
}

export type EdgeClient = {
  functions: Pick<typeof supabase.functions, "invoke">;
};

export type InvokeFunctionOptions = {
  method?: "GET" | "POST";
  body?: Record<string, unknown> | FormData;
  searchParams?: Record<string, string>;
};

/**
 * Shared Supabase Edge Function transport.
 * Every marketplace data read/write goes through a dedicated Edge Function.
 */
export async function invokeFunction<T>(
  name: string,
  options?: InvokeFunctionOptions,
  client: EdgeClient = supabase,
): Promise<T> {
  const query = options?.searchParams
    ? `?${new URLSearchParams(options.searchParams).toString()}`
    : "";
  const method = options?.method ?? "GET";
  const mfaToken = getCamfleaMfaToken();
  const headers = mfaToken ? { "x-camflea-mfa-token": mfaToken } : undefined;
  const invokeOptions = {
    method,
    ...(method === "POST" && options?.body !== undefined ? { body: options.body } : {}),
    ...(headers ? { headers } : {}),
  };
  const { data, error } = await client.functions.invoke(`${name}${query}`, invokeOptions);

  if (error) {
    const context = (error as { context?: unknown }).context;
    const contextJson =
      context && typeof (context as { json?: unknown }).json === "function"
        ? (context as { json: () => Promise<{ error?: string }> }).json()
        : Promise.resolve(undefined);
    const message = await contextJson.then((payload) => payload?.error).catch(() => undefined);
    throw new Error(message ?? error.message ?? "Request failed.");
  }

  return data as T;
}

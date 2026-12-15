import { supabase } from "@/integrations/supabase/client";

let camfleaMfaToken: string | null = null;

export function setCamfleaMfaToken(token: string | null) {
  camfleaMfaToken = token;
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
 * Thin Edge Function transport matching MathVenture's `invokeFunction` pattern.
 * Every browser data read/write goes through a dedicated Supabase Edge Function.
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
  const headers = camfleaMfaToken ? { "x-camflea-mfa-token": camfleaMfaToken } : undefined;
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

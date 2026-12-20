import { createClient } from "@supabase/supabase-js";
import { createSupabaseFetch } from "./fetch";
import type { Database } from "./types";

// The public URL can be reachable only from the browser, so server requests go to the runtime URL of the same backend.
function serverSupabaseUrl(publicUrl: string, supabaseKey: string): string | undefined {
  if (typeof window !== "undefined" || typeof process === "undefined") return undefined;
  const serverUrl = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
  if (
    !serverUrl ||
    serverUrl === publicUrl ||
    process.env["SUPABASE_PUBLISHABLE_KEY"] !== supabaseKey
  ) {
    return undefined;
  }
  return serverUrl;
}

function createSupabaseClient() {
  const env = typeof process !== "undefined" ? process.env : undefined;
  const SUPABASE_URL =
    import.meta.env["VITE_SUPABASE_URL"] || env?.["SUPABASE_URL"] || env?.["VITE_SUPABASE_URL"];
  const SUPABASE_PUBLISHABLE_KEY =
    import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
    env?.["SUPABASE_PUBLISHABLE_KEY"] ||
    env?.["VITE_SUPABASE_PUBLISHABLE_KEY"];

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    const missing = [
      ...(!SUPABASE_URL ? ["SUPABASE_URL"] : []),
      ...(!SUPABASE_PUBLISHABLE_KEY ? ["SUPABASE_PUBLISHABLE_KEY"] : []),
    ];
    const message = `Missing Supabase environment variable(s): ${missing.join(", ")}. Configure the Supabase environment before starting the app.`;
    console.error(`[Supabase] ${message}`);
    throw new Error(message);
  }

  const publicUrl = SUPABASE_URL.replace(/\/+$/, "");
  const serverUrl = serverSupabaseUrl(publicUrl, SUPABASE_PUBLISHABLE_KEY);

  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_PUBLISHABLE_KEY, {
        publicUrl,
        ...(serverUrl ? { serverUrl } : {}),
      }),
    },
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});

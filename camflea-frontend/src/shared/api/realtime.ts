import { supabase } from "@/integrations/supabase/client";

/** Fires `onChange` whenever one of the given marketplace tables changes. Returns an unsubscribe. */
export function subscribeToTables(
  name: string,
  tables: string[],
  onChange: (payload?: unknown) => void,
): () => void {
  let channel = supabase.channel(name);
  for (const table of tables) {
    channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
  }
  channel.subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}

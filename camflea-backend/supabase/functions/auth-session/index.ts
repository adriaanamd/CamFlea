import { createAuthSessionHandler } from "./handler.ts";

Deno.serve(createAuthSessionHandler());

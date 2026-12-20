import { createMfaEmailVerifyHandler } from "./handler.ts";

Deno.serve(createMfaEmailVerifyHandler());

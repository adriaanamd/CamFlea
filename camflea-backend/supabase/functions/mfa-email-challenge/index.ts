import { createMfaEmailChallengeHandler } from "./handler.ts";

Deno.serve(createMfaEmailChallengeHandler());

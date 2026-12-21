import { createFeedbackHandler } from "./handler.ts";

Deno.serve(createFeedbackHandler());

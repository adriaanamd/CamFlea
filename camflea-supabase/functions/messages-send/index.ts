import { createMessagesSendHandler } from "./handler.ts";

Deno.serve(createMessagesSendHandler());

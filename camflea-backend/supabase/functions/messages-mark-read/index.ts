import { createMessagesMarkReadHandler } from "./handler.ts";

Deno.serve(createMessagesMarkReadHandler());

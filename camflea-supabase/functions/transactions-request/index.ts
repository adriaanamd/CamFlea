import { createTransactionsRequestHandler } from "./handler.ts";

Deno.serve(createTransactionsRequestHandler());

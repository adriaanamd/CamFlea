import { createNotificationsReadHandler } from "./handler.ts";

Deno.serve(createNotificationsReadHandler());

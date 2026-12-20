import { createProfilesPublicGetHandler } from "./handler.ts";

Deno.serve(createProfilesPublicGetHandler());

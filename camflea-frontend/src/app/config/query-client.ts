import { QueryClient } from "@tanstack/react-query";

/** Creates a request-isolated QueryClient so SSR requests never share cached data. */
export function createAppQueryClient(): QueryClient {
  return new QueryClient();
}

import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("matches a public student profile route by student UUID", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    const matches = router.matchRoutes(
      "/students/00000000-0000-4000-8000-000000000001",
    );

    expect(matches.at(-1)?.routeId).toBe("/students/$studentId");
  });

  it.each([
    ["/admin", "/admin/"],
    ["/admin/users", "/admin/users"],
    ["/admin/items", "/admin/items"],
    ["/admin/transactions", "/admin/transactions"],
    ["/admin/reports", "/admin/reports"],
    ["/admin/api-docs", "/admin/api-docs"],
  ])("matches %s under the admin layout", (url, routeId) => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });
    const matches = router.matchRoutes(url);

    expect(matches.map((match) => match.routeId)).toContain("/admin");
    expect(matches.at(-1)?.routeId).toBe(routeId);
  });

  it("matches a listing route with its listing ID", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });
    const matches = router.matchRoutes(
      "/listing/00000000-0000-4000-8000-000000000001",
    );

    expect(matches.at(-1)?.routeId).toBe("/listing/$listingId");
  });

  it("matches the admin API documentation route", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    const matches = router.matchRoutes("/admin/api-docs");

    expect(matches.at(-1)?.routeId).toBe("/admin/api-docs");
  });
});

import { clearSignalsCache, createIntelligenceFeedHandler } from "./handler.ts";

const viewerId = "00000000-0000-4000-8000-000000000001";
const ccsSellerId = "00000000-0000-4000-8000-000000000002";
const cbaSellerId = "00000000-0000-4000-8000-000000000003";

function assertEqual(actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`Expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}.`);
  }
}

function assertDeepEqual(actual: unknown, expected: unknown) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`Expected ${expectedJson}, received ${actualJson}.`);
  }
}

function createMockHandler(options: {
  user: { id: string } | null;
  listings: Record<string, unknown>[];
  signals: Record<string, unknown>;
  profiles: Record<string, unknown>[];
}) {
  clearSignalsCache();
  const db = {
    rpc(name: string) {
      assertEqual(name, "marketplace_intelligence_signals");
      return Promise.resolve({ data: options.signals, error: null });
    },
    from(table: string) {
      if (table === "marketplace_listings") {
        const query = {
          select: () => query,
          order: () => query,
          eq: () => query,
          in: () => query,
          limit: () => Promise.resolve({ data: options.listings, error: null }),
        };
        return query;
      }
      if (table === "student_profiles") {
        const query = {
          select: () => query,
          in: () => Promise.resolve({ data: options.profiles, error: null }),
        };
        return query;
      }
      throw new Error(`Unexpected table ${table}`);
    },
  };
  return createIntelligenceFeedHandler({
    getAuthContext: () => Promise.resolve({ db, user: options.user }) as never,
  });
}

const sampleListings = [
  {
    id: "rest-item",
    title: "Dorm Desk Fan",
    description: "Quiet fan",
    category: "Other",
    condition: "Good",
    price_type: "single",
    price: 300,
    price_min: null,
    price_max: null,
    seller_id: cbaSellerId,
    is_pinned: true,
    is_verified: true,
    created_at: "2026-12-20T00:00:00Z",
  },
  {
    id: "ccs-posted",
    title: "Canvas Tote",
    description: "Simple bag",
    category: "Clothes & Accessories",
    condition: "Good",
    price_type: "single",
    price: 200,
    price_min: null,
    price_max: null,
    seller_id: ccsSellerId,
    is_pinned: false,
    is_verified: false,
    created_at: "2026-11-01T00:00:00Z",
  },
];

Deno.test("intelligence-feed ranks browse listings by department and exposes seller department", async () => {
  const handler = createMockHandler({
    user: { id: viewerId },
    listings: sampleListings,
    signals: {
      viewer_department: "ccs",
      seller_departments: { [ccsSellerId]: "ccs", [cbaSellerId]: "cba" },
      interactions: [],
    },
    profiles: [
      {
        user_id: ccsSellerId,
        first_name: "Ana",
        last_name: "Dev",
        school: "Main",
        program: "BSCS",
      },
      { user_id: cbaSellerId, first_name: "Ben", last_name: "Biz", school: "Main", program: "BSA" },
    ],
  });

  const response = await handler(
    new Request("https://camflea.test/intelligence-feed?scope=browse", { method: "GET" }),
  );
  assertEqual(response.status, 200);
  const body = await response.json();
  assertDeepEqual(
    body.listings.map((item: { id: string }) => item.id),
    ["ccs-posted", "rest-item"],
  );
  assertEqual(body.sellers[ccsSellerId].department, "ccs");
  assertEqual(body.sellers[cbaSellerId].department, "cba");
});

Deno.test("intelligence-feed rejects invalid scope query parameter", async () => {
  const handler = createMockHandler({
    user: null,
    listings: [],
    signals: {},
    profiles: [],
  });
  const response = await handler(
    new Request("https://camflea.test/intelligence-feed?scope=invalid", { method: "GET" }),
  );
  assertEqual(response.status, 400);
});

Deno.test("intelligence-feed landing scope returns an array", async () => {
  const handler = createMockHandler({
    user: null,
    listings: sampleListings,
    signals: { community: { other: 1 } },
    profiles: [],
  });
  const response = await handler(
    new Request("https://camflea.test/intelligence-feed?scope=landing", { method: "GET" }),
  );
  assertEqual(response.status, 200);
  const body = await response.json();
  assertEqual(Array.isArray(body), true);
  assertEqual(body.length, 2);
});

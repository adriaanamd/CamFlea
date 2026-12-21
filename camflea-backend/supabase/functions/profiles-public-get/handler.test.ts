import { createProfilesPublicGetHandler } from "./handler.ts";

const studentId = "00000000-0000-4000-8000-000000000001";
const viewer = { id: "00000000-0000-4000-8000-000000000002" };

function assertEqual(actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(
      `Expected ${JSON.stringify(expected)}, received ${
        JSON.stringify(actual)
      }.`,
    );
  }
}

function assertDeepEqual(actual: unknown, expected: unknown) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);
  if (actualJson !== expectedJson) {
    throw new Error(`Expected ${expectedJson}, received ${actualJson}.`);
  }
}

function assertTrue(value: unknown, message: string) {
  if (!value) throw new Error(message);
}

function createDeps({
  user = viewer,
  profile = {
    user_id: studentId,
    first_name: "Ari",
    last_name: "Student",
    school: "Columban College",
    program: "Computer Science",
    year_level: "2nd year",
    profile_image: null,
    bio: "I like useful finds.",
  } as Record<string, unknown> | null,
  listings = [{ id: "listing-1", seller_id: studentId, status: "available" }],
}: {
  user?: { id: string } | null;
  profile?: Record<string, unknown> | null;
  listings?: { id: string; seller_id: string; status: string }[];
} = {}) {
  const calls: string[] = [];
  const db = {
    from(table: string) {
      const chain = {
        select(columns: string) {
          calls.push(`${table}.select:${columns}`);
          return chain;
        },
        eq(column: string, value: string) {
          calls.push(`${table}.eq:${column}:${value}`);
          return chain;
        },
        in(column: string, values: string[]) {
          calls.push(`${table}.in:${column}:${values.join(",")}`);
          return chain;
        },
        maybeSingle() {
          calls.push(`${table}.maybeSingle`);
          return Promise.resolve({ data: profile, error: null });
        },
        order(column: string, options: { ascending: boolean }) {
          calls.push(`${table}.order:${column}:${options.ascending}`);
          return Promise.resolve({ data: listings, error: null });
        },
      };
      return chain;
    },
  };
  return {
    calls,
    handler: createProfilesPublicGetHandler({
      getAuthContext: () => Promise.resolve({ db, user }) as never,
    }),
  };
}

function request(id = studentId) {
  return new Request(
    `https://camflea.test/profiles-public-get?id=${encodeURIComponent(id)}`,
  );
}

Deno.test("profiles-public-get rejects a signed-out visitor before querying", async () => {
  const { calls, handler } = createDeps({ user: null });

  const response = await handler(request());

  assertEqual(response.status, 401);
  assertDeepEqual(calls, []);
});

Deno.test("profiles-public-get rejects a malformed student UUID", async () => {
  const { calls, handler } = createDeps();

  const response = await handler(request("not-a-uuid"));

  assertEqual(response.status, 400);
  assertDeepEqual(calls, []);
});

Deno.test("profiles-public-get selects only approved fields and available listings", async () => {
  const { calls, handler } = createDeps();

  const response = await handler(request());
  assertEqual(response.status, 200);
  const payload = await response.json();
  assertEqual(
    calls[0],
    "student_profiles.select:user_id,first_name,last_name,school,program,year_level,profile_image,bio",
  );
  assertTrue(
    !calls[0]?.includes("email"),
    "The profile projection must omit email.",
  );
  assertTrue(
    !calls[0]?.includes("is_banned"),
    "The profile projection must omit moderation data.",
  );
  assertTrue(
    calls.includes(`marketplace_listings.eq:seller_id:${studentId}`),
    "The listings must be scoped to the requested student.",
  );
  assertTrue(
    calls.includes("marketplace_listings.in:status:available,reserved,sold"),
    "The listings must request only marketplace-visible statuses.",
  );
  assertTrue(
    calls.includes("marketplace_listings.order:created_at:false"),
    "The listings must be newest first.",
  );
  assertDeepEqual(payload.profile, {
    user_id: studentId,
    first_name: "Ari",
    last_name: "Student",
    school: "Columban College",
    program: "Computer Science",
    year_level: "2nd year",
    profile_image: null,
    bio: "I like useful finds.",
  });
  assertDeepEqual(payload.listings, [{
    id: "listing-1",
    seller_id: studentId,
    status: "available",
  }]);
  assertDeepEqual(payload.listingSections, {
    available: [{ id: "listing-1", seller_id: studentId, status: "available" }],
    reserved: [],
    sold: [],
  });
});

Deno.test("profiles-public-get returns an empty result when no profile is visible", async () => {
  const { calls, handler } = createDeps({ profile: null });

  const response = await handler(request());

  assertEqual(response.status, 200);
  assertDeepEqual(await response.json(), { profile: null, listings: [] });
  assertTrue(
    !calls.some((call) => call.startsWith("marketplace_listings.")),
    "Missing profiles must not load listings.",
  );
});

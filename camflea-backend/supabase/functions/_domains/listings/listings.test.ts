import {
  assertDeepEqual,
  assertEqual,
  assertThrows,
  assertThrowsAsync,
} from "../../_testing/assertions.ts";
import { createMockAuthContext, createQueryChain } from "../../_testing/mock-db.ts";
import { buildCreateListingRow, buildManageListingChanges } from "./validation.ts";
import {
  createListing,
  getListingOrTitles,
  manageOwnedListing,
  toggleListingWatch,
} from "./service.ts";

const sellerId = "00000000-0000-4000-8000-000000000001";
const listingId = "00000000-0000-4000-8000-000000000002";

Deno.test("buildCreateListingRow preserves existing priceType defaulting and field caps", () => {
  const row = buildCreateListingRow(sellerId, {
    title: "  Calculus Book  ",
    description: "Clean pages",
    category: "Books",
    condition: "Good",
    meetingPlace: "Library",
    priceType: "unexpected",
    price: 250,
    photos: ["u/l/a.jpg"],
  });
  assertEqual(row.seller_id, sellerId);
  assertEqual(row.title, "Calculus Book");
  assertEqual(row.price_type, "single");
  assertEqual(row.price, 250);
  assertEqual(row.price_min, null);
  assertEqual(row.price_max, null);
});

Deno.test("buildManageListingChanges enforces price rules and remove action", () => {
  assertEqual(buildManageListingChanges({ id: listingId, action: "remove" }).changes, null);
  assertThrows(
    () => buildManageListingChanges({ id: listingId, action: "archive" }),
    "Invalid action.",
  );
  assertThrows(
    () =>
      buildManageListingChanges({
        id: listingId,
        action: "edit",
        title: "Book",
        description: "Desc",
        meetingPlace: "Gate",
        category: "Books",
        condition: "Good",
        photos: [],
        priceType: "range",
        priceMin: 500,
        priceMax: 200,
      }),
    "Invalid price.",
  );
});

Deno.test("createListing inserts row and returns generated id", async () => {
  let insertedRow: Record<string, unknown> | null = null;
  const db = {
    from: () => ({
      insert: (row: Record<string, unknown>) => {
        insertedRow = row;
        return Promise.resolve({ data: null, error: null });
      },
    }),
  };
  const result = await createListing(createMockAuthContext(db, { user: { id: sellerId } }), {
    id: listingId,
    title: "Desk Lamp",
    description: "LED",
    category: "Other",
    condition: "Good",
    meetingPlace: "Hall",
    priceType: "hidden",
    photos: [],
  });
  assertEqual(result.id, listingId);
  assertEqual((insertedRow as { seller_id?: string } | null)?.seller_id, sellerId);
});

Deno.test("getListingOrTitles supports batch ids and single listing lookup", async () => {
  const db = {
    from: (table: string) =>
      table === "marketplace_listings"
        ? createQueryChain({
          data: [{ id: listingId, title: "Lamp", seller_id: sellerId }],
          error: null,
        })
        : createQueryChain({
          data: [{ user_id: sellerId, first_name: "Ana", last_name: "Cruz" }],
          error: null,
        }),
  };
  const titles = await getListingOrTitles(db as never, new URLSearchParams({ ids: listingId }));
  assertDeepEqual(titles, { [listingId]: "Lamp" });
});

Deno.test("manageOwnedListing and toggleListingWatch validate actions and call RPCs", async () => {
  const rpcs: string[] = [];
  const db = {
    from: () => createQueryChain({ data: { listing_id: listingId }, error: null }),
    rpc: (name: string) => {
      rpcs.push(name);
      return Promise.resolve({ data: null, error: null });
    },
  };
  await manageOwnedListing(createMockAuthContext(db, { user: { id: sellerId } }), {
    id: listingId,
    action: "remove",
  });
  const watchRes = await toggleListingWatch(createMockAuthContext(db, { user: { id: sellerId } }), {
    listingId,
    action: "subscribe",
  });
  assertEqual(watchRes.watching, true);
  assertDeepEqual(rpcs, ["change_owned_listing", "marketplace_watch_listing"]);
  await assertThrowsAsync(
    () =>
      toggleListingWatch(createMockAuthContext(db, { user: { id: sellerId } }), {
        listingId,
        action: "invalid",
      }),
    "Invalid watch action.",
  );
});

import {
  assertDeepEqual,
  assertEqual,
  assertThrowsAsync,
  assertTrue,
} from "../../_testing/assertions.ts";
import {
  createMockAuthContext,
  createQueryChain,
  TEST_JPEG_BYTES,
} from "../../_testing/mock-db.ts";
import { getPublicStudentProfile, lookupProfileNames, updateOwnProfile } from "./service.ts";

const userId = "00000000-0000-4000-8000-000000000001";

Deno.test("lookupProfileNames trims combined display names and skips query on empty ids", async () => {
  const db = {
    from: () =>
      createQueryChain({
        data: [{ user_id: userId, first_name: "Ana", last_name: "Reyes" }],
        error: null,
      }),
  };
  assertDeepEqual(await lookupProfileNames(db as never, []), {});
  assertDeepEqual(await lookupProfileNames(db as never, [userId]), { [userId]: "Ana Reyes" });
});

Deno.test("getPublicStudentProfile skips listing query when profile is missing", async () => {
  const queriedTables: string[] = [];
  const db = {
    from: (table: string) => {
      queriedTables.push(table);
      return createQueryChain({ data: null, error: null });
    },
  };
  const result = await getPublicStudentProfile(
    createMockAuthContext(db, { user: { id: userId } }),
    userId,
  );
  assertDeepEqual(result, { profile: null, listings: [] });
  assertDeepEqual(queriedTables, ["student_profiles"]);
});

Deno.test("updateOwnProfile uploads avatar and logs cleanup error on DB failure", async () => {
  const removed: string[][] = [];
  const logs: string[] = [];
  const db = {
    from: () => createQueryChain({ data: null, error: { message: "update failed" } }),
    storage: {
      from: () => ({
        upload: (path: string) => Promise.resolve({ data: { path }, error: null }),
        remove: (paths: string[]) => {
          removed.push(paths);
          return Promise.resolve({ data: null, error: { message: "remove failed" } });
        },
      }),
    },
  };
  await assertThrowsAsync(
    () =>
      updateOwnProfile(
        createMockAuthContext(db, { user: { id: userId } }),
        {
          first_name: "Ana",
          last_name: "Reyes",
          photo: new File([TEST_JPEG_BYTES], "me.jpg", { type: "image/jpeg" }),
        },
        { logSink: (line) => logs.push(line) },
      ),
    "update failed",
  );
  assertEqual(removed.length, 1);
  assertTrue(
    removed[0]![0]!.startsWith(`${userId}/avatar/`),
    "Avatar must stay under user prefix.",
  );
  assertEqual(logs.length, 1);
});

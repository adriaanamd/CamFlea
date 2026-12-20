import { invokeFunction } from "@/shared/api/transport";
import type { ProgramTheme } from "@/shared/lib/program-theme";
import type { Listing } from "../model/listing";

export type DepartmentCode = Exclude<ProgramTheme, "default">;

export type BrowseListingsResult = {
  listings: Listing[];
  sellers: Record<
    string,
    { name: string; school: string | null; department?: DepartmentCode | null }
  >;
};

export const listingApi = {
  landingListings: () =>
    invokeFunction<Listing[]>("intelligence-feed", { searchParams: { scope: "landing" } }),
  browseListings: () =>
    invokeFunction<BrowseListingsResult>("intelligence-feed", {
      searchParams: { scope: "browse" },
    }),
  getListing: (id: string) =>
    invokeFunction<{ listing: Listing | null; seller: string | null }>("listings-get", {
      searchParams: { id },
    }),
  listingTitles: (ids: string[]) =>
    ids.length
      ? invokeFunction<Record<string, string>>("listings-get", {
          searchParams: { ids: ids.join(",") },
        })
      : Promise.resolve({}),
  watchStatus: (listingId: string) =>
    invokeFunction<{ watching: boolean }>("listing-watch", {
      searchParams: { id: listingId },
    }),
};

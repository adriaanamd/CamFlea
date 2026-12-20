import { beforeEach, describe, expect, it, vi } from "vitest";

const invokeMock = vi.hoisted(() => vi.fn());

vi.mock("@/shared/api/transport", () => ({
  invokeFunction: invokeMock,
}));

import { listingApi } from "@/entities/listing";

describe("entities/listing read API", () => {
  beforeEach(() => {
    invokeMock.mockReset();
  });

  it("loads landing and browse feeds from intelligence-feed", async () => {
    invokeMock.mockResolvedValueOnce([]);
    await listingApi.landingListings();
    expect(invokeMock).toHaveBeenCalledWith("intelligence-feed", {
      searchParams: { scope: "landing" },
    });

    invokeMock.mockResolvedValueOnce({ listings: [], sellers: {} });
    await listingApi.browseListings();
    expect(invokeMock).toHaveBeenCalledWith("intelligence-feed", {
      searchParams: { scope: "browse" },
    });
  });

  it("loads a single listing and short-circuits empty listingTitles", async () => {
    invokeMock.mockResolvedValueOnce({ listing: null, seller: null });
    await listingApi.getListing("l-1");
    expect(invokeMock).toHaveBeenCalledWith("listings-get", { searchParams: { id: "l-1" } });

    expect(await listingApi.listingTitles([])).toEqual({});
    expect(invokeMock).toHaveBeenCalledTimes(1);

    invokeMock.mockResolvedValueOnce({ "l-1": "Book" });
    await listingApi.listingTitles(["l-1", "l-2"]);
    expect(invokeMock).toHaveBeenLastCalledWith("listings-get", {
      searchParams: { ids: "l-1,l-2" },
    });
  });
});

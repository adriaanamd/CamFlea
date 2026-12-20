import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  bootstrap: vi.fn(),
  onChange: vi.fn(),
  resolvePhotoUrls: vi.fn(),
  subscribeToTables: vi.fn(),
}));

vi.mock("@/shared/api/transport", () => ({
  invokeFunction: mocks.bootstrap,
  setCamfleaMfaToken: vi.fn(),
}));
vi.mock("@/shared/api/storage", () => ({
  resolvePhotoUrls: mocks.resolvePhotoUrls,
}));
vi.mock("@/shared/api/realtime", () => ({
  subscribeToTables: mocks.subscribeToTables,
}));
vi.mock("@/features/authentication", () => ({
  authApi: { onChange: mocks.onChange },
}));

import { MarketplaceDataProvider, useMarketplaceData } from "@/app/marketplace-data/marketplace-data-context";
import { queryKeys } from "@/shared/api/query-keys";

const snapshot = (userId: string | null) => ({
  userId,
  profile: null,
  profiles: {},
  listings: [],
  transactions: [],
  notifications: [],
  messages: [],
});

describe("app account isolation with queryKeys", () => {
  let authChange: (event: string) => void;
  let client: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.onChange.mockImplementation((callback) => {
      authChange = callback;
      return () => {};
    });
    mocks.resolvePhotoUrls.mockResolvedValue([]);
    mocks.subscribeToTables.mockReturnValue(() => {});
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => client.clear());

  function setup() {
    return renderHook(() => useMarketplaceData(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>
          <MarketplaceDataProvider>{children}</MarketplaceDataProvider>
        </QueryClientProvider>
      ),
    });
  }

  it("clears domain caches and bootstrap cache on SIGNED_OUT", async () => {
    mocks.bootstrap.mockResolvedValueOnce(snapshot("user-a"));
    client.setQueryData(queryKeys.listings.detail("l-1"), { id: "l-1" });
    client.setQueryData(queryKeys.messages.thread("u-2"), [{ id: "m-1" }]);

    const { result } = setup();
    await act(async () => {
      await result.current.ensureLoaded();
    });
    await waitFor(() => expect(result.current.data?.userId).toBe("user-a"));

    act(() => authChange("SIGNED_OUT"));

    expect(client.getQueryData(queryKeys.marketplace.bootstrap())).toBeUndefined();
    expect(client.getQueryData(queryKeys.listings.detail("l-1"))).toBeUndefined();
    expect(client.getQueryData(queryKeys.messages.thread("u-2"))).toBeUndefined();
  });
});

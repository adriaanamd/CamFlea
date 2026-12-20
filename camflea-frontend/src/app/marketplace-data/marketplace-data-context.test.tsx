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

import { MarketplaceDataProvider, useMarketplaceData } from "./marketplace-data-context";

const snapshot = (userId: string | null) => ({
  userId,
  profile: null,
  profiles: {},
  listings: [],
  transactions: [],
  notifications: [],
  messages: [],
});

describe("marketplace bootstrap cache", () => {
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

  it("shares cached data until an explicit refresh", async () => {
    mocks.bootstrap
      .mockResolvedValueOnce(snapshot("first"))
      .mockResolvedValueOnce(snapshot("second"));
    const { result } = setup();
    await act(async () => {
      await result.current.ensureLoaded();
    });
    await act(async () => {
      await result.current.ensureLoaded();
    });
    expect(mocks.bootstrap).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.data?.userId).toBe("first"));
    await act(async () => {
      await result.current.refresh();
    });
    await waitFor(() => expect(result.current.data?.userId).toBe("second"));
    expect(mocks.bootstrap).toHaveBeenCalledTimes(2);
  });

  it("does not restore a previous user's in-flight data after sign-out", async () => {
    let finish!: (value: ReturnType<typeof snapshot>) => void;
    mocks.bootstrap.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const { result } = setup();
    let pending!: Promise<unknown>;
    act(() => {
      pending = result.current.ensureLoaded();
    });
    await waitFor(() => expect(mocks.bootstrap).toHaveBeenCalledTimes(1));
    act(() => authChange("SIGNED_OUT"));
    await act(async () => {
      finish(snapshot("previous-user"));
      await pending;
    });
    expect(result.current.data).toBeNull();
    expect(client.getQueryData(["marketplace", "bootstrap"])).toBeUndefined();
  });

  it("loads the new user's data when the account changes", async () => {
    mocks.bootstrap
      .mockResolvedValueOnce(snapshot("first"))
      .mockResolvedValueOnce(snapshot("second"));
    const { result } = setup();
    await act(async () => {
      await result.current.ensureLoaded();
    });
    act(() => authChange("SIGNED_IN"));
    await waitFor(() => expect(result.current.data?.userId).toBe("second"));
  });
});

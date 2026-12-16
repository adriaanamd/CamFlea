import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react";

import {
  authClient,
  camfleaApi,
  resolvePhotoUrls,
  subscribeToTables,
  type Bootstrap,
} from "@/lib/camflea-api";

type MarketplaceDataContextValue = {
  data: Bootstrap | null;
  ensureLoaded: () => Promise<Bootstrap | null>;
  refresh: () => Promise<Bootstrap | null>;
};

const MarketplaceDataContext = createContext<MarketplaceDataContextValue | null>(null);

async function loadMarketplaceData(): Promise<Bootstrap> {
  const data = await camfleaApi.bootstrap();
  const profileEntries = Object.entries(data.profiles);
  const photos = [
    data.profile?.profile_image ?? "",
    ...profileEntries.map(([, profile]) => profile.profile_image ?? ""),
  ];
  const resolvedPhotos = await resolvePhotoUrls(photos);
  const profileImage = data.profile?.profile_image;

  return {
    ...data,
    profile:
      data.profile && profileImage
        ? { ...data.profile, profile_image: resolvedPhotos[0] ?? null }
        : data.profile,
    profiles: Object.fromEntries(
      profileEntries.map(([id, profile], index) => [
        id,
        {
          ...profile,
          profile_image: profile.profile_image ? (resolvedPhotos[index + 1] ?? null) : null,
        },
      ]),
    ),
  };
}

export function MarketplaceDataProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const queryKey = ["marketplace", "bootstrap"] as const;
  const { data = null } = useQuery({ queryKey, queryFn: loadMarketplaceData, enabled: false });

  const load = useCallback(
    async (force: boolean) => {
      try {
        return await queryClient.fetchQuery({
          queryKey: ["marketplace", "bootstrap"],
          queryFn: loadMarketplaceData,
          staleTime: force ? 0 : Infinity,
          retry: false,
        });
      } catch (error) {
        console.error("Unable to load marketplace data", error);
        return null;
      }
    },
    [queryClient],
  );

  const ensureLoaded = useCallback(() => load(false), [load]);
  const refresh = useCallback(() => load(true), [load]);

  useEffect(() => {
    return authClient.onChange((event) => {
      if (event === "SIGNED_OUT" || event === "SIGNED_IN") {
        // Cancel first so an earlier account's in-flight response cannot refill the cache.
        void queryClient.cancelQueries({ queryKey: ["marketplace", "bootstrap"] });
        void queryClient.resetQueries({ queryKey: ["marketplace", "bootstrap"], exact: true });
      }
      if (event === "SIGNED_IN" || event === "USER_UPDATED") void refresh();
    });
  }, [queryClient, refresh]);

  useEffect(() => {
    if (!data?.userId) return;
    return subscribeToTables(
      `camflea-${data.userId}`,
      ["marketplace_transactions", "marketplace_messages", "marketplace_notifications"],
      () => void refresh(),
    );
  }, [data?.userId, refresh]);

  return (
    <MarketplaceDataContext.Provider value={{ data, ensureLoaded, refresh }}>
      {children}
    </MarketplaceDataContext.Provider>
  );
}

export function useMarketplaceData() {
  const context = useContext(MarketplaceDataContext);
  if (!context) throw new Error("useMarketplaceData must be used inside MarketplaceDataProvider");
  return context;
}

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, type ReactNode } from "react";

import type { Listing } from "@/entities/listing";
import type { Message } from "@/entities/message";
import type { Notification } from "@/entities/notification";
import type { Profile } from "@/entities/student";
import type { Transaction } from "@/entities/transaction";
import { authApi } from "@/features/authentication";
import { queryKeys } from "@/shared/api/query-keys";
import { subscribeToTables } from "@/shared/api/realtime";
import { resolvePhotoUrls } from "@/shared/api/storage";
import { invokeFunction } from "@/shared/api/transport";

export type Bootstrap = {
  userId: string | null;
  profile: Profile | null;
  profiles: Record<string, Profile>;
  listings: Listing[];
  transactions: Transaction[];
  notifications: Notification[];
  messages: Message[];
};

type MarketplaceDataContextValue = {
  data: Bootstrap | null;
  ensureLoaded: () => Promise<Bootstrap | null>;
  refresh: () => Promise<Bootstrap | null>;
};

const MarketplaceDataContext = createContext<MarketplaceDataContextValue | null>(null);

async function loadMarketplaceData(): Promise<Bootstrap> {
  const data = await invokeFunction<Bootstrap>("marketplace-bootstrap");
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
  const bootstrapKey = queryKeys.marketplace.bootstrap();
  const { data = null } = useQuery({
    queryKey: bootstrapKey,
    queryFn: loadMarketplaceData,
    enabled: false,
  });

  const load = useCallback(
    async (force: boolean) => {
      try {
        return await queryClient.fetchQuery({
          queryKey: queryKeys.marketplace.bootstrap(),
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
    return authApi.onChange((event) => {
      if (event === "SIGNED_OUT" || event === "SIGNED_IN") {
        // Cancel and clear all cached domain queries so an earlier account's
        // in-flight response or cached screen data cannot leak across sessions.
        void queryClient.cancelQueries();
        queryClient.clear();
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

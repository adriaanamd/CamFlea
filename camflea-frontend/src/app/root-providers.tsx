import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AppSessionProvider, PersistentAppShell } from "@/app/session/camflea-page-shell";
import { MarketplaceDataProvider } from "@/app/marketplace-data/marketplace-data-context";

export function RootProviders({
  queryClient,
  children,
}: {
  queryClient: QueryClient;
  children: ReactNode;
}) {
  return (
    <QueryClientProvider client={queryClient}>
      <AppSessionProvider>
        <MarketplaceDataProvider>
          <PersistentAppShell>{children}</PersistentAppShell>
        </MarketplaceDataProvider>
      </AppSessionProvider>
    </QueryClientProvider>
  );
}

import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { AppSessionProvider, PersistentAppShell } from "@/components/camflea-page-shell";
import { MarketplaceDataProvider } from "@/components/marketplace-data-context";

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

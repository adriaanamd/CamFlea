import type { Tables } from "@/integrations/supabase/types";
import { camfleaApi } from "@/lib/camflea-api";

export type LandingListing = Tables<"marketplace_listings">;

export function splitDemoTitle(title: string): { isDemo: boolean; cleanTitle: string } {
  const match = title.match(/^\[DEMO DATA\]\s*(.+)$/i);
  if (!match) return { isDemo: false, cleanTitle: title };
  return { isDemo: true, cleanTitle: match[1] ?? "" };
}

export function cleanDemoDescription(description: string): string {
  return description.replace(/^\[DEMO DATA\]\s*/i, "");
}

export async function loadLandingListings(): Promise<LandingListing[]> {
  return camfleaApi.landingListings();
}

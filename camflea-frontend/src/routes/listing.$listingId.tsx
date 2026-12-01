import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ListingDetail } from "@/features/listings/listing-detail";
import { CamFleaPageShell } from "@/components/camflea-page-shell";
import { FeedbackState } from "@/components/feedback-state";
import { camfleaApi } from "@/lib/camflea-api";
import type { Tables } from "@/integrations/supabase/types";

export const Route = createFileRoute("/listing/$listingId")({ component: ListingRoute });
function ListingRoute() {
  const { listingId } = Route.useParams() as { listingId: string };
  const [listing, setListing] = useState<Tables<"marketplace_listings"> | null>(null);
  const [seller, setSeller] = useState("Campus student");
  const [state, setState] = useState<"loading" | "ready" | "error" | "missing">("loading");
  useEffect(() => {
    let active = true;
    void (async () => {
      let result;
      try {
        result = await camfleaApi.getListing(listingId);
      } catch {
        if (active) setState("error");
        return;
      }
      if (!active) return;
      if (!result.listing) {
        setState("missing");
        return;
      }
      setListing(result.listing);
      if (result.seller) setSeller(result.seller);
      setState("ready");
    })();
    return () => {
      active = false;
    };
  }, [listingId]);
  if (state === "loading")
    return (
      <CamFleaPageShell>
        <FeedbackState kind="loading" title="Loading listing…" />
      </CamFleaPageShell>
    );
  if (state === "error")
    return (
      <CamFleaPageShell>
        <FeedbackState
          kind="error"
          title="Could not load this listing"
          copy="Check your connection and try again."
          action={
            <button
              type="button"
              className="rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground"
              onClick={() => location.reload()}
            >
              Try again
            </button>
          }
        />
      </CamFleaPageShell>
    );
  if (state === "missing" || !listing)
    return (
      <CamFleaPageShell>
        <FeedbackState
          kind="unavailable"
          title="Listing unavailable"
          copy="This listing may have been removed or is not visible."
          action={
            <Link to="/browse" className="font-semibold text-primary underline">
              Browse listings
            </Link>
          }
        />
      </CamFleaPageShell>
    );
  return (
    <CamFleaPageShell>
      <ListingDetail listing={listing} seller={seller} />
    </CamFleaPageShell>
  );
}

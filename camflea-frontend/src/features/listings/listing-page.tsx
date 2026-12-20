import { FeedbackState } from "@/components/feedback/feedback-state";
import { ListingDetail } from "@/features/listings/listing-detail";
import type { Tables } from "@/integrations/supabase/types";
import { camfleaApi } from "@/lib/camflea-api";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export function ListingPage({ listingId }: { listingId: string }) {
  const [listing, setListing] = useState<Tables<"marketplace_listings"> | null>(null);
  const [seller, setSeller] = useState("Campus student");
  const [state, setState] = useState<"loading" | "ready" | "error" | "missing">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setState("loading");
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
  }, [listingId, attempt]);
  if (state === "loading") return <FeedbackState kind="loading" title="Loading listing…" />;
  if (state === "error")
    return (
      <FeedbackState
        kind="error"
        title="Could not load this listing"
        copy="Check your connection and try again."
        action={
          <button
            type="button"
            className="min-h-11 rounded-full bg-primary px-5 py-2.5 font-semibold text-primary-foreground"
            onClick={() => setAttempt((count) => count + 1)}
          >
            Try again
          </button>
        }
      />
    );
  if (state === "missing" || !listing)
    return (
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
    );
  return <ListingDetail listing={listing} seller={seller} />;
}

import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, MapPin, UserRound } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { formatListingPrice } from "@/features/browse/domain";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { camfleaApi, currentUserId, resolvePhotoUrls } from "@/lib/camflea-api";
import { useOptionalAccountStatus } from "@/components/account-status-context";
import { StatusPill } from "@/components/status-pill";
export function ListingDetail({
  listing,
  seller = "Campus student",
  onMessage,
  onPurchase,
  onReport,
}: {
  listing: Tables<"marketplace_listings">;
  seller?: string;
  onMessage?: () => void;
  onPurchase?: () => void;
  onReport?: () => void;
}) {
  const accountStatus = useOptionalAccountStatus();
  const navigate = useNavigate();
  const [action, setAction] = useState<"message" | "report" | "purchase" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function open(next: NonNullable<typeof action>) {
    setError("");
    setAction(next);
  }
  const [selected, setSelected] = useState(0);
  const [photoUrls, setPhotoUrls] = useState<(string | null)[]>([]);
  useEffect(() => {
    let active = true;
    setSelected(0);
    void resolvePhotoUrls(listing.photos).then((urls) => {
      if (active) setPhotoUrls(urls);
    });
    return () => {
      active = false;
    };
  }, [listing.photos]);
  const selectedUrl = photoUrls[selected] ?? null;
  const available = listing.status === "available";
  const marketplaceDisabled = accountStatus ? !accountStatus.canUseMarketplace : false;
  const actionsDisabled = !available || marketplaceDisabled;
  return (
    <div className="listing-detail-page">
      <Dialog
        open={!!action}
        onOpenChange={(value) => {
          if (!value && !busy) setAction(null);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {action === "message"
              ? "Message seller"
              : action === "report"
                ? "Report listing"
                : "Add to cart"}
          </DialogTitle>
          <DialogDescription>
            {listing.title} ? {seller}
            {action === "purchase" &&
              " ? Review your cart in My transactions before requesting to buy."}
          </DialogDescription>
          <form
            className="form-stack"
            onSubmit={async (event) => {
              event.preventDefault();
              const content = String(new FormData(event.currentTarget).get("content") ?? "").trim();
              if (action !== "purchase" && !content) return setError("Please enter some details.");
              setBusy(true);
              setError("");
              try {
                const id = await currentUserId();
                if (!id) {
                  await navigate({ to: "/auth" });
                  return;
                }
                if (id === listing.seller_id)
                  return setError("This is your own listing. Manage it in My profile.");
                if (action === "message") {
                  await camfleaApi.sendMessage(listing.seller_id, content, listing.id);
                  toast.success("Message sent");
                } else if (action === "report") {
                  await camfleaApi.submitReport(listing.id, listing.seller_id, content);
                  toast.success("Report sent for review");
                } else {
                  await camfleaApi.addToCart(listing.id);
                  toast.success("Added to cart");
                  await navigate({ to: "/transactions" });
                }
                setAction(null);
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "Could not complete this action. Please try again.",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            {action !== "purchase" && (
              <label className="grid gap-2">
                {action === "message" ? "Message" : "Reason for report"}
                <textarea
                  className="p-3 rounded-lg border"
                  name="content"
                  rows={4}
                  maxLength={action === "message" ? 2000 : 1000}
                  required
                />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <Button disabled={busy}>
              {action === "message"
                ? "Send message"
                : action === "report"
                  ? "Submit report"
                  : "Add to cart"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <section aria-label="Listing photos" className="space-y-3">
        <Link
          to="/browse"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Back to browse
        </Link>
        <div className="aspect-square overflow-hidden rounded-3xl bg-muted">
          {selectedUrl ? (
            <img
              className="h-full w-full object-cover"
              src={selectedUrl}
              alt={`${listing.title} photo ${selected + 1}`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              No photos available
            </div>
          )}
        </div>
        {listing.photos.length > 1 && (
          <div className="flex flex-wrap gap-2">
            {listing.photos.map((photo, index) => (
              <button
                key={photo}
                type="button"
                aria-label={`Show photo ${index + 1}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className={`h-16 w-16 overflow-hidden rounded-xl border-2 transition ${
                  selected === index
                    ? "border-primary"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                {photoUrls[index] ? (
                  <img
                    src={photoUrls[index] ?? undefined}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span aria-hidden="true" className="block h-full w-full bg-muted" />
                )}
              </button>
            ))}
          </div>
        )}
      </section>
      <section className="space-y-5">
        <p className="text-sm capitalize text-muted-foreground">{listing.category}</p>
        <h1 className="text-3xl font-semibold">{listing.title}</h1>
        <p className="text-2xl font-semibold text-primary">{formatListingPrice(listing)}</p>
        <p className="flex flex-wrap items-center gap-2">
          <span className="capitalize">{listing.condition}</span>
          <span aria-hidden="true">·</span>
          <StatusPill
            status={listing.status}
            label={available ? "Available" : `${listing.status} — unavailable`}
          />
        </p>
        <div>
          <h2 className="font-semibold">Description</h2>
          <p className="whitespace-pre-wrap text-muted-foreground">{listing.description}</p>
        </div>
        <p className="flex items-center gap-2">
          <MapPin size={16} aria-hidden="true" className="text-primary" />
          <span>
            <strong>Meet-up place:</strong> {listing.meeting_place}
          </span>
        </p>
        <p className="flex items-center gap-2">
          <UserRound size={16} aria-hidden="true" className="text-primary" />
          <span>
            <strong>Seller:</strong>{" "}
            <Link
              to="/students/$studentId"
              params={{ studentId: listing.seller_id }}
              className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded-sm"
            >
              {seller}
            </Link>
          </span>
        </p>
        {!available && (
          <p role="note" className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
            This item is no longer available, so messaging and purchase are disabled.
          </p>
        )}
        {marketplaceDisabled && available && (
          <p role="note" className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
            Your account is restricted. You can browse listings, but you cannot message or purchase.
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={onMessage ?? (() => open("message"))}
            className="rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Message seller
          </button>
          <button
            type="button"
            disabled={actionsDisabled}
            onClick={onPurchase ?? (() => open("purchase"))}
            className="rounded-xl border px-4 py-2 font-semibold transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            Purchase
          </button>
          <button
            type="button"
            onClick={onReport ?? (() => open("report"))}
            className="rounded-xl border px-4 py-2 transition hover:bg-accent"
          >
            Report listing
          </button>
        </div>
      </section>
    </div>
  );
}

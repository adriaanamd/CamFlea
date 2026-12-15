import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, ImagePlus, MapPin, UserRound } from "lucide-react";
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
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [watching, setWatching] = useState(false);
  const [watchBusy, setWatchBusy] = useState(false);
  function open(next: NonNullable<typeof action>) {
    setError("");
    setAction(next);
  }
  const [selected, setSelected] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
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
  useEffect(() => {
    let active = true;
    setViewerId(null);
    setWatching(false);
    if (listing.status !== "reserved") return;
    void currentUserId().then((id) => {
      if (!active) return;
      setViewerId(id);
      if (id && id !== listing.seller_id) {
        void camfleaApi
          .listingWatch(listing.id)
          .then((result) => {
            if (active) setWatching(result.watching);
          })
          .catch(() => undefined);
      }
    });
    return () => {
      active = false;
    };
  }, [listing.id, listing.seller_id, listing.status]);
  const selectedUrl = photoUrls[selected] ?? null;
  const selectedPath = listing.photos[selected] ?? "";
  const selectedIsVideo = /\.(?:mp4|mov|avi|wmv|webm|m4v)(?:\?|$)/i.test(selectedPath);
  const available = listing.status === "available";
  const marketplaceDisabled = accountStatus ? !accountStatus.canUseMarketplace : false;
  const actionsDisabled = !available || marketplaceDisabled;
  const moveMedia = useCallback(
    (direction: -1 | 1) => {
      if (listing.photos.length < 2) return;
      setSelected((current) => (current + direction + listing.photos.length) % listing.photos.length);
    },
    [listing.photos.length],
  );
  useEffect(() => {
    if (!zoomOpen || listing.photos.length < 2) return;
    function handleMediaKey(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") moveMedia(-1);
      if (event.key === "ArrowRight") moveMedia(1);
    }
    window.addEventListener("keydown", handleMediaKey);
    return () => window.removeEventListener("keydown", handleMediaKey);
  }, [listing.photos.length, moveMedia, zoomOpen]);
  async function toggleWatch() {
    if (!viewerId) {
      await navigate({ to: "/auth" });
      return;
    }
    setWatchBusy(true);
    try {
      const result = await camfleaApi.listingWatch(
        listing.id,
        watching ? "unsubscribe" : "subscribe",
      );
      setWatching(result.watching);
      toast.success(
        result.watching
          ? "We’ll let you know if it becomes available."
          : "Availability updates turned off.",
      );
    } catch (watchError) {
      toast.error(
        watchError instanceof Error ? watchError.message : "Could not update availability updates.",
      );
    } finally {
      setWatchBusy(false);
    }
  }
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
            {listing.title} · {seller}
            {action === "purchase" &&
              " Review your cart in My transactions before requesting to buy."}
          </DialogDescription>
          <form
            className="form-stack"
            onSubmit={async (event) => {
              event.preventDefault();
              const formData = new FormData(event.currentTarget);
              const content = String(formData.get("content") ?? "").trim();
              const reportReason = String(formData.get("reason") ?? "").trim();
              const reportDetails = String(formData.get("details") ?? "").trim();
              const reportFiles = Array.from(formData.getAll("files")).filter(
                (value): value is File => value instanceof File && value.size > 0,
              );
              if (action === "message" && !content) return setError("Please enter a message.");
              if (action === "report" && !reportReason) return setError("Choose a report reason.");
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
                  if (reportDetails || reportFiles.length) {
                    await camfleaApi.submitReport(
                      listing.id,
                      listing.seller_id,
                      reportReason,
                      reportDetails,
                      reportFiles,
                    );
                  } else {
                    await camfleaApi.submitReport(listing.id, listing.seller_id, reportReason);
                  }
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
            {action === "message" && (
              <label className="grid gap-2">
                Message
                <textarea
                  className="p-3 rounded-lg border"
                  name="content"
                  rows={4}
                  maxLength={2000}
                  required
                />
              </label>
            )}
            {action === "report" && (
              <>
                <label className="grid gap-2">
                  Reason for report
                  <select className="rounded-lg border p-3" name="reason" required defaultValue="">
                    <option value="" disabled>
                      Choose a reason
                    </option>
                    <option value="Duplicate">Duplicate listing</option>
                    <option value="Prohibited item">Prohibited item</option>
                    <option value="Misleading listing">Misleading listing</option>
                    <option value="Scam or fraud concern">Scam or fraud concern</option>
                    <option value="Harassment or unsafe behavior">
                      Harassment or unsafe behavior
                    </option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                <label className="grid gap-2">
                  Details (optional)
                  <textarea
                    className="rounded-lg border p-3"
                    name="details"
                    rows={4}
                    maxLength={1000}
                    placeholder="Add details that will help staff review this report."
                  />
                </label>
                <label className="grid gap-2">
                  Evidence images (optional)
                  <span className="flex items-center gap-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                    <ImagePlus size={17} aria-hidden="true" />
                    <input
                      type="file"
                      name="files"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(event) => {
                        if (event.target.files && event.target.files.length > 5) {
                          event.target.value = "";
                          setError("You can attach up to five images.");
                        }
                      }}
                    />
                  </span>
                  <span className="text-xs text-muted-foreground">
                    JPEG, PNG, or WebP up to 5 MB each.
                  </span>
                </label>
              </>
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
      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent className="max-w-5xl bg-black/95 p-2">
          <DialogTitle className="sr-only">Expanded listing photo</DialogTitle>
          <DialogDescription className="sr-only">{listing.title}</DialogDescription>
          <div className="listing-lightbox-frame">
            {selectedUrl ? (
              <img
                src={selectedUrl}
                alt={`${listing.title} expanded photo ${selected + 1}`}
                className="max-h-[82vh] w-full rounded object-contain"
              />
            ) : null}
            {listing.photos.length > 1 ? (
              <>
                <button
                  type="button"
                  className="listing-media-control listing-media-control-prev"
                  onClick={() => moveMedia(-1)}
                  aria-label="Previous listing photo"
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="listing-media-control listing-media-control-next"
                  onClick={() => moveMedia(1)}
                  aria-label="Next listing photo"
                >
                  <ChevronRight aria-hidden="true" />
                </button>
                <span className="listing-lightbox-count" aria-live="polite">
                  {selected + 1} / {listing.photos.length}
                </span>
              </>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
      <section aria-label="Listing photos" className="space-y-3">
        <Link
          to="/browse"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Back to browse
        </Link>
        <div className="relative aspect-square overflow-hidden rounded-3xl bg-muted">
          {selectedUrl ? (
            selectedIsVideo ? (
              <video
                className="h-full w-full object-contain"
                src={selectedUrl}
                controls
                preload="metadata"
              />
            ) : (
              <button
                type="button"
                className="h-full w-full cursor-zoom-in"
                onClick={() => setZoomOpen(true)}
              >
                <img
                  className="h-full w-full object-cover"
                  src={selectedUrl}
                  alt={`${listing.title} photo ${selected + 1}`}
                />
                <span className="sr-only">Open photo larger</span>
              </button>
            )
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              No photos available
            </div>
          )}
          {listing.photos.length > 1 ? (
            <>
              <button
                type="button"
                className="listing-media-control listing-media-control-prev"
                onClick={() => moveMedia(-1)}
                aria-label="Previous listing photo"
              >
                <ChevronLeft aria-hidden="true" />
              </button>
              <button
                type="button"
                className="listing-media-control listing-media-control-next"
                onClick={() => moveMedia(1)}
                aria-label="Next listing photo"
              >
                <ChevronRight aria-hidden="true" />
              </button>
              <span className="listing-media-count" aria-live="polite">
                {selected + 1} / {listing.photos.length}
              </span>
            </>
          ) : null}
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
                  /\.(?:mp4|mov|avi|wmv|webm|m4v)(?:\?|$)/i.test(photo) ? (
                    <video
                      src={photoUrls[index] ?? undefined}
                      muted
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <img
                      src={photoUrls[index] ?? undefined}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  )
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
        {listing.status === "reserved" && viewerId !== listing.seller_id ? (
          <Button
            type="button"
            variant="outline"
            disabled={watchBusy}
            onClick={() => void toggleWatch()}
          >
            {watchBusy
              ? "Saving…"
              : watching
                ? "Stop availability updates"
                : "Notify me when available"}
          </Button>
        ) : null}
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

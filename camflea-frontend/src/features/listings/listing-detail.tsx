import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, ImagePlus, MapPin, UserRound } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { formatListingPrice } from "@/features/listings/format-listing-price";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { camfleaApi, currentUserId, resolvePhotoUrls } from "@/lib/camflea-api";
import { useOptionalAccountStatus } from "@/components/account/account-status-context";
import { StatusPill } from "@/components/feedback/status-pill";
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
  const [reportFileCount, setReportFileCount] = useState(0);
  const touchStartX = useRef<number | null>(null);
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
  function handleTouchStart(event: TouchEvent) {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  }
  function handleTouchEnd(event: TouchEvent) {
    if (touchStartX.current === null || listing.photos.length < 2) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 45) moveMedia(delta < 0 ? 1 : -1);
  }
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
              <label className="grid gap-2 text-sm font-medium">
                Message
                <textarea
                  className="min-h-[104px] w-full rounded-lg border border-input bg-background p-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:text-sm"
                  name="content"
                  rows={4}
                  maxLength={2000}
                  placeholder="Ask about condition, availability, or a campus meet-up spot…"
                  required
                />
              </label>
            )}
            {action === "report" && (
              <>
                <label className="grid gap-2 text-sm font-medium">
                  Reason for report
                  <select
                    className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:text-sm"
                    name="reason"
                    required
                    defaultValue=""
                  >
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
                <label className="grid gap-2 text-sm font-medium">
                  Details (optional)
                  <textarea
                    className="min-h-[104px] w-full rounded-lg border border-input bg-background p-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:text-sm"
                    name="details"
                    rows={4}
                    maxLength={1000}
                    placeholder="Add details that will help staff review this report."
                  />
                </label>
                <label className="grid gap-2 text-sm font-medium">
                  Evidence images (optional)
                  <span className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-input bg-background p-3 text-sm text-muted-foreground transition-colors hover:border-primary/60">
                    <ImagePlus size={17} aria-hidden="true" className="shrink-0 text-primary" />
                    <input
                      type="file"
                      name="files"
                      className="min-w-0 flex-1 text-xs file:mr-2 file:min-h-8 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-secondary-foreground"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(event) => {
                        const count = event.target.files?.length ?? 0;
                        if (count > 5) {
                          event.target.value = "";
                          setReportFileCount(0);
                          setError("You can attach up to five images.");
                        } else {
                          setReportFileCount(count);
                        }
                      }}
                    />
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {reportFileCount > 0
                      ? `${reportFileCount} ${reportFileCount === 1 ? "image" : "images"} selected · `
                      : ""}
                    JPEG, PNG, or WebP up to 5 MB each.
                  </span>
                </label>
              </>
            )}
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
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
        <DialogContent className="max-w-5xl border-white/15 bg-black/95 p-2 text-white [&>button]:bg-black/70 [&>button]:text-white [&>button]:opacity-100 [&>button:hover]:bg-black/90">
          <DialogTitle className="sr-only">Expanded listing photo</DialogTitle>
          <DialogDescription className="sr-only">{listing.title}</DialogDescription>
          <div
            className="listing-lightbox-frame"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {selectedUrl ? (
              <img
                src={selectedUrl}
                alt={`${listing.title} expanded photo ${selected + 1}`}
                className="max-h-[82dvh] w-full rounded object-contain"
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
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Back to browse
        </Link>
        <div
          className="listing-detail-media relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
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
          <div className="listing-thumb-strip flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible">
            {listing.photos.map((photo, index) => (
              <button
                key={photo}
                type="button"
                aria-label={`Show photo ${index + 1}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${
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
        <div className="listing-action-bar flex flex-wrap gap-2.5 pt-2">
          <Button
            type="button"
            disabled={actionsDisabled}
            onClick={onMessage ?? (() => open("message"))}
          >
            Message seller
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={actionsDisabled}
            onClick={onPurchase ?? (() => open("purchase"))}
          >
            Purchase
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={onReport ?? (() => open("report"))}
          >
            Report listing
          </Button>
        </div>
      </section>
    </div>
  );
}

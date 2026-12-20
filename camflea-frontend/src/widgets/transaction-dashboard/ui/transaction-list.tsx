import { ConfirmAction } from "@/shared/ui/feedback/confirm-action";
import { Field } from "@/shared/ui/layout/form-field";
import { StatusPill } from "@/shared/ui/feedback/status-pill";
import { Button } from "@/shared/ui/button";
import { Textarea } from "@/shared/ui/textarea";
import type { Listing } from "@/entities/listing";
import type { Profile } from "@/entities/student";
import type { Transaction } from "@/entities/transaction";
import { submitFeedback } from "@/features/submit-feedback";
import { resolvePhotoUrls } from "@/shared/api/storage";
import type { TransactionAction } from "@/lib/camflea-workflow";
import { nameOf, priceOf, shortDate } from "@/lib/marketplace-format";
import { Link } from "@tanstack/react-router";
import { Check, PackageCheck, ShoppingBag, Tag } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function TransactionList({
  entries,
  listings,
  profiles,
  currentUser,
  onAction,
  busy,
}: {
  entries: Transaction[];
  listings: Listing[];
  profiles: Record<string, Profile>;
  currentUser: string;
  onAction: (transaction: Transaction, action: TransactionAction, reason?: string) => void;
  busy: boolean;
}) {
  if (!entries.length)
    return (
      <div className="transaction-empty">
        <PackageCheck size={20} />
        <span>No transactions in this section.</span>
      </div>
    );
  return (
    <div className="transaction-list">
      {entries.map((transaction) => {
        const item = listings.find((listing) => listing.id === transaction.listing_id);
        const isBuyer = transaction.buyer_id === currentUser;
        const otherPerson = profiles[isBuyer ? transaction.seller_id : transaction.buyer_id];
        const actions: { key: TransactionAction; text: string; style?: "default" | "outline" }[] =
          [];
        if (isBuyer && transaction.status === "cart")
          actions.push({ key: "request", text: "Request to buy" });
        if (!isBuyer && transaction.status === "requested")
          actions.push({ key: "accept", text: "Accept request" });
        if (isBuyer && transaction.status === "sent")
          actions.push({ key: "received", text: "Mark as received" });
        if (!isBuyer && transaction.status === "received")
          actions.push({ key: "complete", text: "Complete sale" });
        if (["cart", "requested", "sent", "received"].includes(transaction.status))
          actions.push({ key: "cancel", text: "Cancel", style: "outline" });
        return (
          <article className="transaction-row" key={transaction.id}>
            <div className="transaction-thumb">
              {item?.photos?.[0] ? (
                <TransactionImage path={item.photos[0]} label={item.title} />
              ) : (
                <ShoppingBag size={22} />
              )}
            </div>
            <div className="transaction-info">
              <div className="transaction-title-line">
                {item ? (
                  <Link
                    to="/listing/$listingId"
                    params={{ listingId: item.id }}
                    className="transaction-listing-link"
                  >
                    <strong>{item.title}</strong>
                  </Link>
                ) : (
                  <strong>CamFlea listing</strong>
                )}
                <StatusPill status={transaction.status} />
              </div>
              <span>
                {item ? priceOf(item) : "Listing unavailable"} <span className="meta-dot">·</span>{" "}
                {isBuyer ? "Seller" : "Buyer"}: {nameOf(otherPerson)}
              </span>
              <small>Started {shortDate(transaction.created_at)}</small>
            </div>
            <div className="transaction-controls">
              {isBuyer && transaction.status === "completed" && (
                <PurchaseFeedback key={transaction.id} transaction={transaction} />
              )}
              {actions.map((action) => (
                <TransactionActionButton
                  key={action.key}
                  action={action}
                  transaction={transaction}
                  itemTitle={item?.title ?? "this listing"}
                  busy={busy}
                  onAction={onAction}
                />
              ))}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function PurchaseFeedback({ transaction }: { transaction: Transaction }) {
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  if (submitted || transaction.reviewed) {
    return (
      <span role="status" className="transaction-feedback-done">
        Feedback submitted
      </span>
    );
  }
  const ratingId = `tx-rating-${transaction.id}`;
  const commentId = `tx-comment-${transaction.id}`;
  return (
    <details className="transaction-feedback">
      <summary className="text-command cursor-pointer">Leave feedback</summary>
      <form
        className="form-stack mt-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          setSaving(true);
          try {
            await submitFeedback(
              transaction.id,
              Number(data.get("rating")),
              String(data.get("message")).trim(),
            );
            setSubmitted(true);
          } catch {
            toast.error("Could not submit feedback. Refresh and try again.");
          } finally {
            setSaving(false);
          }
        }}
      >
        <Field label="Seller rating" htmlFor={ratingId}>
          <select id={ratingId} required name="rating" className="native-select w-full" defaultValue="">
            <option value="" disabled>
              Choose stars
            </option>
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "star" : "stars"}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Public comment (optional)" htmlFor={commentId}>
          <Textarea id={commentId} name="message" maxLength={1000} />
        </Field>
        <Button size="sm" className="w-full sm:w-auto" disabled={saving}>
          Submit feedback
        </Button>
      </form>
    </details>
  );
}

function TransactionActionButton({
  action,
  transaction,
  itemTitle,
  busy,
  onAction,
}: {
  action: { key: TransactionAction; text: string; style?: "default" | "outline" };
  transaction: Transaction;
  itemTitle: string;
  busy: boolean;
  onAction: (transaction: Transaction, action: TransactionAction, reason?: string) => void;
}) {
  const button = (
    <Button
      size="sm"
      className="min-h-11 sm:min-h-0"
      variant={action.style ?? "default"}
      disabled={busy}
      onClick={action.key === "cancel" ? undefined : () => onAction(transaction, action.key)}
    >
      {action.key === "complete" && <Check size={14} />}
      {action.text}
    </Button>
  );
  if (action.key !== "cancel") return button;
  return (
    <ConfirmAction
      description={`Cancel the transaction for ${itemTitle}? This will stop the current purchase flow.`}
      confirmLabel="Cancel transaction"
      reasonLabel="Optional cancellation reason"
      onConfirm={(reason) => onAction(transaction, action.key, reason)}
    >
      {button}
    </ConfirmAction>
  );
}

function TransactionImage({ path, label }: { path: string; label: string }) {
  const [url, setUrl] = useState<string | null>(/^https?:\/\//.test(path) ? path : null);
  useEffect(() => {
    if (/^https?:\/\//.test(path)) return;
    let active = true;
    void resolvePhotoUrls([path]).then(([signed]) => {
      if (active) setUrl(signed ?? null);
    });
    return () => {
      active = false;
    };
  }, [path]);
  return url ? <img src={url} alt={label} /> : <Tag size={22} />;
}

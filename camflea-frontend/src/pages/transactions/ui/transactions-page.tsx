import { useState } from "react";
import { toast } from "sonner";

import type { Listing } from "@/entities/listing";
import type { Profile } from "@/entities/student";
import {
  canTakeTransactionAction,
  type Transaction,
  type TransactionAction,
  type TransactionStatus,
} from "@/entities/transaction";
import { MfaScreen, type MfaScreenState } from "@/features/email-mfa";
import { requestPurchase } from "@/features/purchase-listing";
import { transitionTransaction } from "@/features/transition-transaction";
import { PageTitle } from "@/shared/ui/layout/page-title";
import { SignInPrompt } from "@/shared/ui/layout/sign-in-prompt";
import { TransactionList } from "@/widgets/transaction-dashboard";

export type TransactionsPageScreen = MfaScreenState & {
  data: {
    userId: string | null;
    transactions: Transaction[];
    listings: Listing[];
    profiles: Record<string, Profile>;
  } | null;
  navigate: (options: { to: "/auth" }) => Promise<void> | void;
};

export function TransactionsPage({ screen }: { screen: TransactionsPageScreen }) {
  const { data, loadData, navigate, mfaChallengeId } = screen;
  const userId = data?.userId ?? null;
  const transactions = data?.transactions ?? [];
  const listings = data?.listings ?? [];
  const profiles = data?.profiles ?? {};
  const [busy, setBusy] = useState(false);

  async function transactionAction(
    transaction: Transaction,
    action: TransactionAction,
    reason?: string,
  ) {
    if (!userId) {
      toast.error("Sign in to continue");
      return;
    }
    if (!canTakeTransactionAction(transaction.status as TransactionStatus, action)) {
      toast.error("That transaction step is no longer available");
      return;
    }
    setBusy(true);
    try {
      if (action === "request") {
        await requestPurchase(transaction.id);
        toast.success("Purchase request sent to the seller");
      } else {
        await transitionTransaction(transaction.id, action, reason);
        toast.success(action === "complete" ? "Sale completed" : "Transaction updated");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That step could not be completed.");
    }
    await loadData();
    setBusy(false);
  }

  if (mfaChallengeId) return <MfaScreen screen={screen} />;
  const cartEntries = transactions.filter(
    (transaction) => transaction.buyer_id === userId && transaction.status === "cart",
  );
  const activeEntries = transactions.filter(
    (transaction) =>
      ["requested", "sent", "received"].includes(transaction.status) &&
      (transaction.buyer_id === userId || transaction.seller_id === userId),
  );
  const completedEntries = transactions.filter(
    (transaction) =>
      transaction.status === "completed" &&
      (transaction.buyer_id === userId || transaction.seller_id === userId),
  );

  return (
    <div className="legacy-route-content">
      <div className="main-stage">
        <section className="content-view">
          <PageTitle
            eyebrow="THE DEALS YOU’RE MAKING"
            title="My transactions"
            subtitle="From the first request to hand-off."
          />
          {!userId ? (
            <SignInPrompt onSignIn={() => void navigate({ to: "/auth" })} />
          ) : (
            <>
              <nav aria-label="Transaction sections" className="transaction-jump-strip">
                <a href="#tx-cart" className="transaction-jump-pill">
                  Cart ({cartEntries.length})
                </a>
                <a href="#tx-active" className="transaction-jump-pill">
                  Active ({activeEntries.length})
                </a>
                <a href="#tx-completed" className="transaction-jump-pill">
                  Completed ({completedEntries.length})
                </a>
              </nav>
              <div id="tx-cart" className="transaction-sections">
                <div className="section-head">
                  <div>
                    <h2>Cart</h2>
                    <p>Items you’re thinking about</p>
                  </div>
                  <span className="section-count">{cartEntries.length}</span>
                </div>
                <TransactionList
                  entries={cartEntries}
                  listings={listings}
                  profiles={profiles}
                  currentUser={userId}
                  onAction={transactionAction}
                  busy={busy}
                />
              </div>
              <div id="tx-active" className="transaction-sections">
                <div className="section-head">
                  <div>
                    <h2>Currently buying & selling</h2>
                    <p>Your active hand-offs</p>
                  </div>
                  <span className="section-count">{activeEntries.length}</span>
                </div>
                <TransactionList
                  entries={activeEntries}
                  listings={listings}
                  profiles={profiles}
                  currentUser={userId}
                  onAction={transactionAction}
                  busy={busy}
                />
              </div>
              <div id="tx-completed" className="transaction-sections">
                <div className="section-head">
                  <div>
                    <h2>Completed</h2>
                    <p>Good finds, good hand-offs</p>
                  </div>
                  <span className="section-count">{completedEntries.length}</span>
                </div>
                <TransactionList
                  entries={completedEntries}
                  listings={listings}
                  profiles={profiles}
                  currentUser={userId}
                  onAction={transactionAction}
                  busy={busy}
                />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

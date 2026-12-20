import { PageTitle } from "@/shared/ui/layout/page-title";
import { SignInPrompt } from "@/shared/ui/layout/sign-in-prompt";
import { MfaScreen } from "@/features/auth/mfa-screen";
import { useMarketplaceScreen } from "@/features/auth/use-marketplace-screen";
import { camfleaApi, type Transaction } from "@/lib/camflea-api";
import { canTakeTransactionAction, type TransactionAction } from "@/lib/camflea-workflow";
import { useState } from "react";
import { toast } from "sonner";
import { TransactionList } from "@/widgets/transaction-dashboard";

export function TransactionsPage() {
  const screen = useMarketplaceScreen();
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
    if (
      !canTakeTransactionAction(
        transaction.status as Parameters<typeof canTakeTransactionAction>[0],
        action,
      )
    ) {
      toast.error("That transaction step is no longer available");
      return;
    }
    setBusy(true);
    try {
      if (action === "request") {
        await camfleaApi.requestPurchase(transaction.id);
        toast.success("Purchase request sent to the seller");
      } else {
        await camfleaApi.transitionTransaction(transaction.id, action, reason);
        toast.success(action === "complete" ? "Sale completed" : "Transaction updated");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That step could not be completed.");
    }
    await loadData();
    setBusy(false);
  }

  if (mfaChallengeId) return <MfaScreen screen={screen} />;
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
                  Cart (
                  {
                    transactions.filter(
                      (transaction) =>
                        transaction.buyer_id === userId && transaction.status === "cart",
                    ).length
                  }
                  )
                </a>
                <a href="#tx-active" className="transaction-jump-pill">
                  Active (
                  {
                    transactions.filter(
                      (transaction) =>
                        ["requested", "sent", "received"].includes(transaction.status) &&
                        (transaction.buyer_id === userId || transaction.seller_id === userId),
                    ).length
                  }
                  )
                </a>
                <a href="#tx-completed" className="transaction-jump-pill">
                  Completed (
                  {
                    transactions.filter(
                      (transaction) =>
                        transaction.status === "completed" &&
                        (transaction.buyer_id === userId || transaction.seller_id === userId),
                    ).length
                  }
                  )
                </a>
              </nav>
              <div id="tx-cart" className="transaction-sections">
                <div className="section-head">
                  <div>
                    <h2>Cart</h2>
                    <p>Items you’re thinking about</p>
                  </div>
                  <span className="section-count">
                    {
                      transactions.filter(
                        (transaction) =>
                          transaction.buyer_id === userId && transaction.status === "cart",
                      ).length
                    }
                  </span>
                </div>
                <TransactionList
                  entries={transactions.filter(
                    (transaction) =>
                      transaction.buyer_id === userId && transaction.status === "cart",
                  )}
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
                  <span className="section-count">
                    {
                      transactions.filter(
                        (transaction) =>
                          ["requested", "sent", "received"].includes(transaction.status) &&
                          (transaction.buyer_id === userId || transaction.seller_id === userId),
                      ).length
                    }
                  </span>
                </div>
                <TransactionList
                  entries={transactions.filter(
                    (transaction) =>
                      ["requested", "sent", "received"].includes(transaction.status) &&
                      (transaction.buyer_id === userId || transaction.seller_id === userId),
                  )}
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
                  <span className="section-count">
                    {
                      transactions.filter(
                        (transaction) =>
                          transaction.status === "completed" &&
                          (transaction.buyer_id === userId || transaction.seller_id === userId),
                      ).length
                    }
                  </span>
                </div>
                <TransactionList
                  entries={transactions.filter(
                    (transaction) =>
                      transaction.status === "completed" &&
                      (transaction.buyer_id === userId || transaction.seller_id === userId),
                  )}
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

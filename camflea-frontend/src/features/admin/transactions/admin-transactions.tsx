import { Check, Copy, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { StatusPill } from "@/components/feedback/status-pill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  AdminListing,
  AdminTransaction,
  AdminUser,
} from "@/features/admin/workspace/admin-dashboard-data";
import { formatListingPrice } from "@/features/listings/format-listing-price";

import {
  ADMIN_TABLE_PAGE_SIZE,
  AdminPagination,
  shortDate,
  usePagination,
} from "@/features/admin/shared/admin-pagination";
function formatSnapshotPrice(transaction: AdminTransaction) {
  return formatListingPrice({
    price_type: transaction.price_type_snapshot ?? "hidden",
    price: transaction.price_snapshot,
    price_min: transaction.price_min_snapshot,
    price_max: transaction.price_max_snapshot,
  });
}

export function TransactionMonitoring({
  transactions,
  users,
  listings,
}: {
  transactions: AdminTransaction[];
  users: AdminUser[];
  listings: AdminListing[];
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "updated">("newest");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const userNames = useMemo(
    () =>
      new Map(users.map((user) => [user.user_id, `${user.first_name} ${user.last_name}`.trim()])),
    [users],
  );
  const listingNames = useMemo(
    () => new Map(listings.map((listing) => [listing.id, listing.title])),
    [listings],
  );

  const statusList = useMemo(
    () => [...new Set(transactions.map((transaction) => transaction.status))],
    [transactions],
  );

  const statusCounts = useMemo(
    () => ({
      all: transactions.length,
      pending: transactions.filter((t) => t.status === "pending").length,
      accepted: transactions.filter((t) => t.status === "accepted").length,
      completed: transactions.filter((t) => t.status === "completed").length,
      cancelled: transactions.filter((t) => t.status === "cancelled").length,
    }),
    [transactions],
  );

  const visibleTransactions = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = transactions.filter(
      (transaction) =>
        (status === "all" || transaction.status === status) &&
        (!query ||
          `${transaction.id} ${userNames.get(transaction.buyer_id) ?? ""} ${userNames.get(transaction.seller_id) ?? ""} ${listingNames.get(transaction.listing_id) ?? transaction.listing_title_snapshot ?? ""}`
            .toLowerCase()
            .includes(query)),
    );

    return [...filtered].sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      if (sortBy === "updated") {
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [transactions, status, search, sortBy, userNames, listingNames]);

  const {
    page,
    totalPages,
    pagedItems: paginatedTransactions,
    setPage,
  } = usePagination(
    visibleTransactions,
    ADMIN_TABLE_PAGE_SIZE,
    `${status}::${search.trim().toLowerCase()}::${sortBy}`,
  );

  async function copyTransactionId(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  return (
    <section className="admin-table-section" aria-labelledby="transaction-monitoring-heading">
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">TRANSACTION LEDGER</p>
          <h2 id="transaction-monitoring-heading">Transaction monitoring</h2>
          <p>
            Search the full purchase flow, including participants, pricing snapshots, and status.
          </p>
        </div>
        <div className="admin-count-badge" aria-live="polite">
          Showing <strong>{visibleTransactions.length}</strong> of{" "}
          <strong>{transactions.length}</strong>
        </div>
      </div>

      <div className="admin-toolbar">
        <div
          className="admin-chip-strip"
          role="group"
          aria-label="Quick transaction status filters"
        >
          {(
            [
              { id: "all", label: "All", count: statusCounts.all },
              { id: "pending", label: "Pending", count: statusCounts.pending },
              { id: "accepted", label: "Accepted", count: statusCounts.accepted },
              { id: "completed", label: "Completed", count: statusCounts.completed },
              { id: "cancelled", label: "Cancelled", count: statusCounts.cancelled },
            ] as const
          ).map((chip) => {
            const active = status === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                className={`admin-filter-chip${active ? " is-active" : ""}`}
                aria-pressed={active}
                onClick={() => setStatus(chip.id)}
              >
                <span>{chip.label}</span>
                <span className="admin-filter-chip-count">{chip.count}</span>
              </button>
            );
          })}
        </div>

        <div className="admin-filter-row">
          <Label>
            Search transactions
            <div className="admin-search-input-wrap">
              <Search aria-hidden="true" className="admin-search-icon" />
              <Input
                aria-label="Search transactions"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ID, buyer, seller, or item"
                className="admin-search-input"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear transaction search"
                  className="admin-search-clear"
                  onClick={() => setSearch("")}
                >
                  <X aria-hidden="true" size={14} />
                </button>
              ) : null}
            </div>
          </Label>
          <Label>
            Status
            <select
              aria-label="Filter transactions by status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">All statuses</option>
              {statusList.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Label>
          <Label>
            Sort by
            <select
              aria-label="Sort transactions"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as "newest" | "oldest" | "updated")}
            >
              <option value="newest">Newest created</option>
              <option value="updated">Recently updated</option>
              <option value="oldest">Oldest created</option>
            </select>
          </Label>
        </div>
      </div>

      <div className="admin-transaction-table-wrap">
        <table className="admin-transaction-table">
          <thead>
            <tr>
              <th>Transaction</th>
              <th>Item</th>
              <th>Snapshot</th>
              <th>Buyer</th>
              <th>Seller</th>
              <th>Status</th>
              <th>Created</th>
              <th>Updated</th>
            </tr>
          </thead>
          <tbody>
            {paginatedTransactions.map((transaction) => (
              <tr key={transaction.id}>
                <td data-label="Transaction">
                  <div className="admin-tx-id-cell">
                    <code>{transaction.id.slice(0, 8)}…</code>
                    <button
                      type="button"
                      className="admin-copy-id-btn"
                      aria-label={`Copy transaction ID ${transaction.id}`}
                      onClick={() => void copyTransactionId(transaction.id)}
                    >
                      {copiedId === transaction.id ? (
                        <Check aria-hidden="true" size={14} className="text-primary" />
                      ) : (
                        <Copy aria-hidden="true" size={14} />
                      )}
                    </button>
                  </div>
                </td>
                <td data-label="Item" className="admin-tx-item-cell">
                  <strong>
                    {listingNames.get(transaction.listing_id) ??
                      transaction.listing_title_snapshot ??
                      "Listing unavailable"}
                  </strong>
                  {transaction.cancellation_reason ? (
                    <small>Reason: {transaction.cancellation_reason}</small>
                  ) : null}
                </td>
                <td data-label="Snapshot" className="font-semibold text-primary">
                  {formatSnapshotPrice(transaction)}
                </td>
                <td data-label="Buyer">{userNames.get(transaction.buyer_id) ?? "Unknown"}</td>
                <td data-label="Seller">{userNames.get(transaction.seller_id) ?? "Unknown"}</td>
                <td data-label="Status">
                  <StatusPill status={transaction.status} label={transaction.status} />
                </td>
                <td data-label="Created">{shortDate(transaction.created_at)}</td>
                <td data-label="Updated">{shortDate(transaction.updated_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visibleTransactions.length ? (
          <p className="admin-empty-card">No transactions match these filters.</p>
        ) : null}
      </div>

      <AdminPagination
        label="Transaction monitoring pagination"
        page={page}
        totalPages={totalPages}
        totalItems={visibleTransactions.length}
        pageSize={ADMIN_TABLE_PAGE_SIZE}
        onPageChange={setPage}
      />
    </section>
  );
}

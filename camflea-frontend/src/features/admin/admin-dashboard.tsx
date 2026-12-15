import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Flag,
  Package,
  Pin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  UserRound,
  X,
  XCircle,
} from "lucide-react";

import { ConfirmAction } from "@/components/confirm-action";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AdminAnalyticsChart,
  type AdminChartKind,
  type AdminChartLabelKind,
} from "@/features/admin/admin-analytics-chart";
import { AdminItemManagement } from "@/features/admin/admin-item-management";
import { AdminListingPreview } from "@/features/admin/admin-listing-preview";
import { AdminUserManagement } from "@/features/admin/admin-user-management";
import {
  adminDeleteListing,
  adminSetAccountStatus,
  adminSetListingFlags,
  adminWarnUser,
  loadAdminWorkspace,
  type AdminWorkspaceData,
} from "@/features/admin/admin-actions";
import type {
  AdminDistribution,
  AdminListing,
  AdminReport,
  AdminTransaction,
  AdminUser,
} from "@/features/admin/admin-dashboard-data";
import { formatListingPrice } from "@/features/browse/domain";
import { showSuccessToast } from "@/lib/notifications";
import { reviewAdminReport } from "@/features/admin/report-actions";
import { camfleaApi } from "@/lib/camflea-api";

export type AdminTab = "dashboard" | "users" | "items" | "transactions" | "reports";

type LoadWorkspace = () => Promise<AdminWorkspaceData>;
type WarnUser = (input: { userId: string; reason?: string }) => Promise<{ warningCount: number }>;
type SetAccountStatus = (input: {
  userId: string;
  status: "active" | "restricted" | "banned";
  reason?: string;
  restrictionExpiresAt?: string | null;
}) => Promise<{ success: boolean }>;
type SetListingFlags = (input: {
  listingId: string;
  isPinned: boolean;
  isVerified: boolean;
}) => Promise<{ success: boolean }>;
type DeleteListing = (input: {
  listingId: string;
  reason?: string;
}) => Promise<{ success: boolean }>;
type ReviewReport = (input: {
  id: string;
  status: "open" | "reviewed" | "dismissed";
}) => Promise<{ id: string }>;

const defaultLoadWorkspace: LoadWorkspace = () => loadAdminWorkspace();
const defaultWarnUser: WarnUser = (input) => adminWarnUser(input);
const defaultSetAccountStatus: SetAccountStatus = (input) => adminSetAccountStatus(input);
const defaultSetListingFlags: SetListingFlags = (input) => adminSetListingFlags(input);
const defaultDeleteListing: DeleteListing = (input) => adminDeleteListing(input);
const defaultReviewReport: ReviewReport = (input) => reviewAdminReport(input);

const TAB_META: Record<
  AdminTab,
  { eyebrow: string; title: string; subtitle: string }
> = {
  dashboard: {
    eyebrow: "CAMFLEA OPERATIONS",
    title: "Admin dashboard",
    subtitle: "Marketplace health, moderation queues, and live campus activity.",
  },
  users: {
    eyebrow: "CAMFLEA OPERATIONS · ACCOUNTS",
    title: "Account directory",
    subtitle: "Inspect student accounts, warnings, restrictions, and bans.",
  },
  items: {
    eyebrow: "CAMFLEA OPERATIONS · INVENTORY",
    title: "Listing moderation",
    subtitle: "Audit posted items, pin trusted listings, and remove policy violations.",
  },
  transactions: {
    eyebrow: "CAMFLEA OPERATIONS · LEDGER",
    title: "Transaction ledger",
    subtitle: "Trace purchase requests, hand-off progress, and cancellation notes.",
  },
  reports: {
    eyebrow: "CAMFLEA OPERATIONS · TRUST & SAFETY",
    title: "Safety & reports queue",
    subtitle: "Triage student reports, inspect evidence, and record decisions.",
  },
};

export function AdminDashboard({
  tab: activeTab = "dashboard",
  loadWorkspace = defaultLoadWorkspace,
  warnUser = defaultWarnUser,
  setAccountStatus = defaultSetAccountStatus,
  setListingFlags = defaultSetListingFlags,
  deleteListing = defaultDeleteListing,
  reviewReport = defaultReviewReport,
}: {
  tab?: AdminTab;
  loadWorkspace?: LoadWorkspace;
  warnUser?: WarnUser;
  setAccountStatus?: SetAccountStatus;
  setListingFlags?: SetListingFlags;
  deleteListing?: DeleteListing;
  reviewReport?: ReviewReport;
}) {
  const [workspace, setWorkspace] = useState<AdminWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const headerMeta = TAB_META[activeTab];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void loadWorkspace()
      .then((data) => {
        if (active) {
          setWorkspace(data);
          setLastUpdated(new Date());
        }
      })
      .catch(() => {
        if (active)
          setError("Unable to load the admin workspace. Check your administrator access.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadWorkspace, refreshKey]);

  async function runAction(
    action: () => Promise<unknown>,
    successMessage = "Admin action completed.",
  ) {
    setError(null);
    try {
      await action();
      showSuccessToast(successMessage);
      setRefreshKey((key) => key + 1);
    } catch {
      setError("The admin action could not be completed. Refresh and try again.");
    }
  }

  return (
    <section className="admin-workspace content-view">
      <header className="admin-workspace-header">
        <div className="admin-workspace-title-block">
          <p className="eyebrow">{headerMeta.eyebrow}</p>
          <h1>{headerMeta.title}</h1>
          <p className="admin-workspace-subtitle">{headerMeta.subtitle}</p>
        </div>
        <div className="admin-header-actions">
          {lastUpdated ? (
            <span className="admin-last-updated">
              Synced{" "}
              {new Intl.DateTimeFormat("en-PH", { timeStyle: "short" }).format(lastUpdated)}
            </span>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
          >
            <RefreshCw aria-hidden="true" className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        </div>
      </header>

      {error ? (
        <div className="admin-alert" role="alert">
          <span>
            <AlertCircle aria-hidden="true" /> {error}
          </span>
          <Button type="button" variant="outline" onClick={() => setRefreshKey((key) => key + 1)}>
            Retry
          </Button>
        </div>
      ) : null}

      {loading && !workspace ? <AdminWorkspaceSkeleton /> : null}
      {!loading && !workspace && !error ? <p role="status">No admin data is available.</p> : null}

      {workspace ? (
        <div className="admin-tabpanel">
          {activeTab === "dashboard" ? <DashboardOverview data={workspace} /> : null}
          {activeTab === "users" ? (
            <AdminUserManagement
              users={workspace.users}
              onAction={runAction}
              warnUser={warnUser}
              setAccountStatus={setAccountStatus}
            />
          ) : null}
          {activeTab === "items" ? (
            <AdminItemManagement
              listings={workspace.listings}
              users={workspace.users}
              onAction={runAction}
              setListingFlags={setListingFlags}
              deleteListing={deleteListing}
            />
          ) : null}
          {activeTab === "transactions" ? (
            <TransactionMonitoring
              transactions={workspace.transactions}
              users={workspace.users}
              listings={workspace.listings}
            />
          ) : null}
          {activeTab === "reports" ? (
            <ReportsCenter
              reports={workspace.reports}
              users={workspace.users}
              listings={workspace.listings}
              onAction={runAction}
              reviewReport={reviewReport}
            />
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function AdminWorkspaceSkeleton() {
  return (
    <div className="admin-skeleton" role="status" aria-busy="true">
      <span className="sr-only">Loading admin dashboard…</span>
      <div className="admin-kpi-grid">
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index} className="admin-metric-card admin-skeleton-card">
            <div className="h-9 w-9 animate-pulse rounded-xl bg-muted" />
            <div className="space-y-2">
              <div className="h-3 w-20 animate-pulse rounded bg-muted" />
              <div className="h-6 w-14 animate-pulse rounded bg-muted" />
            </div>
          </Card>
        ))}
      </div>
      <Card className="p-6 space-y-4">
        <div className="h-4 w-36 animate-pulse rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-52 animate-pulse rounded-xl bg-muted" />
          <div className="h-52 animate-pulse rounded-xl bg-muted" />
        </div>
      </Card>
    </div>
  );
}

function DashboardOverview({ data }: { data: AdminWorkspaceData }) {
  const { analytics } = data;
  const activeUsers = data.users.filter((u) => u.status === "active").length;
  const flaggedUsers = data.users.filter((u) => u.status !== "active").length;
  const availableItems = data.listings.filter((l) => l.status === "available").length;
  const pinnedItems = data.listings.filter((l) => l.is_pinned).length;
  const soldItems = data.listings.filter((l) => l.status === "sold").length;
  const completedTx = data.transactions.filter((t) => t.status === "completed").length;
  const activeTx = data.transactions.filter(
    (t) => t.status === "pending" || t.status === "accepted",
  ).length;
  const cancelledTx = data.transactions.filter((t) => t.status === "cancelled").length;
  const openReports = data.reports.filter((r) => r.status === "open").length;
  const completionRate = data.transactions.length
    ? Math.round((completedTx / data.transactions.length) * 100)
    : 0;

  return (
    <div className="admin-dashboard-content">
      <div className="admin-kpi-grid">
        <MetricCard
          label="Total users"
          value={data.users.length}
          hint={
            flaggedUsers > 0
              ? `${activeUsers} active · ${flaggedUsers} restricted/banned`
              : `${activeUsers} active accounts`
          }
          tone="green"
          icon={<UserRound aria-hidden="true" />}
        />
        <MetricCard
          label="Available items"
          value={availableItems}
          hint={`${data.listings.length} total · ${soldItems} sold`}
          tone="teal"
          icon={<Pin aria-hidden="true" />}
        />
        <MetricCard
          label="Transactions"
          value={data.transactions.length}
          hint={`${completedTx} completed · ${activeTx} in progress`}
          tone="blue"
          icon={<Check aria-hidden="true" />}
        />
        <MetricCard
          label="Open reports"
          value={openReports}
          hint={openReports > 0 ? `${openReports} awaiting review` : "All caught up"}
          tone={openReports > 0 ? "amber" : "green"}
          icon={<ShieldCheck aria-hidden="true" />}
        />
      </div>

      <nav className="admin-triage-strip" aria-label="Operational queues">
        <a href="/admin/reports" className={`admin-triage-link${openReports > 0 ? " is-urgent" : ""}`}>
          <span className="admin-triage-meta">
            <strong>Reports queue</strong>
            <small>{openReports > 0 ? `${openReports} open case(s)` : "Queue clear"}</small>
          </span>
          <ArrowRight aria-hidden="true" size={15} />
        </a>
        <a href="/admin/users" className={`admin-triage-link${flaggedUsers > 0 ? " is-urgent" : ""}`}>
          <span className="admin-triage-meta">
            <strong>Account moderation</strong>
            <small>{flaggedUsers > 0 ? `${flaggedUsers} restricted / banned` : "No active flags"}</small>
          </span>
          <ArrowRight aria-hidden="true" size={15} />
        </a>
        <a href="/admin/items" className="admin-triage-link">
          <span className="admin-triage-meta">
            <strong>Listing inventory</strong>
            <small>{pinnedItems} pinned · {availableItems} live</small>
          </span>
          <ArrowRight aria-hidden="true" size={15} />
        </a>
        <a href="/admin/transactions" className="admin-triage-link">
          <span className="admin-triage-meta">
            <strong>Active hand-offs</strong>
            <small>{activeTx} pending / accepted</small>
          </span>
          <ArrowRight aria-hidden="true" size={15} />
        </a>
      </nav>

      <AnalyticsSection
        eyebrow="Campus demographics"
        title="User analytics"
        note={`${data.users.length} student ${data.users.length === 1 ? "profile" : "profiles"}`}
        distributions={[analytics.usersByYear, analytics.studentsByProgram]}
        labels={["Users by year level", "Students by program"]}
        kinds={["column", "bar"]}
        valueLabels={["Users", "Students"]}
        categoryLabels={["Year level", "Program"]}
        labelKinds={["default", "default"]}
      />
      <AnalyticsSection
        eyebrow="Inventory breakdown"
        title="Marketplace analytics"
        note={`${data.listings.length} total ${data.listings.length === 1 ? "listing" : "listings"}`}
        columns={3}
        distributions={[
          analytics.listingsByCategory,
          analytics.listingsByStatus,
          analytics.listingsByCondition,
        ]}
        labels={["Items by type", "Items by status", "Items by condition"]}
        kinds={["bar", "donut", "column"]}
        valueLabels={["Listings", "Listings", "Listings"]}
        categoryLabels={["Item type", "Status", "Condition"]}
        labelKinds={["default", "listing-status", "default"]}
      />
      <AnalyticsSection
        eyebrow="Pricing distribution"
        title="Pricing analytics"
        distributions={[analytics.listingsByPriceRange, analytics.listingsByPriceType]}
        labels={["Items by price range", "Price type distribution"]}
        kinds={["column", "donut"]}
        valueLabels={["Listings", "Listings"]}
        categoryLabels={["Price range", "Price type"]}
        labelKinds={["default", "price-type"]}
      />
      <section className="admin-analytics-section" aria-labelledby="section-Transaction analytics">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Purchase funnel</p>
            <h2 id="section-Transaction analytics">Transaction analytics</h2>
          </div>
          <span className="admin-analytics-note">
            {data.transactions.length
              ? `${completionRate}% completion rate`
              : "No transactions yet"}
          </span>
        </div>
        <div className="admin-analytics-grid">
          <DistributionCard
            title="Transaction status"
            values={analytics.transactionsByStatus}
            kind="donut"
            valueLabel="Transactions"
            categoryLabel="Transaction status"
            labelKind="transaction-status"
          />
          <Card className="admin-distribution-card admin-funnel-summary-card">
            <h3>Fulfillment snapshot</h3>
            <div className="admin-funnel-stats">
              <div className="admin-funnel-stat">
                <span>Completion rate</span>
                <strong>{completionRate}%</strong>
              </div>
              <div className="admin-funnel-stat">
                <span>Completed</span>
                <strong>{completedTx}</strong>
              </div>
              <div className="admin-funnel-stat">
                <span>Active (pending / accepted)</span>
                <strong>{activeTx}</strong>
              </div>
              <div className="admin-funnel-stat">
                <span>Cancelled</span>
                <strong>{cancelledTx}</strong>
              </div>
            </div>
            <p className="admin-funnel-footnote">
              {analytics.averageDaysToSell === null
                ? "Average time to sell appears once the first purchase completes."
                : `Completed listings sell in ${analytics.averageDaysToSell} days on average.`}
            </p>
          </Card>
        </div>
      </section>

      <section className="admin-analytics-section" aria-labelledby="admin-trends-heading">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">Growth &amp; safety</p>
            <h2 id="admin-trends-heading">Trends &amp; reports</h2>
          </div>
          <span className="admin-analytics-note">
            {analytics.averageDaysToSell === null
              ? "No completed sales yet"
              : `${analytics.averageDaysToSell} average days to sell`}
          </span>
        </div>
        <div className="admin-analytics-grid">
          <DistributionCard
            title="Listing trends over time"
            values={analytics.listingsByMonth}
            kind="area"
            valueLabel="Listings"
            categoryLabel="Month"
            labelKind="month"
          />
          <DistributionCard
            title="Reports by violation type"
            values={analytics.reportsByReason}
            kind="bar"
            valueLabel="Reports"
            categoryLabel="Violation type"
          />
        </div>
      </section>
    </div>
  );
}

function AnalyticsSection({
  eyebrow = "Analytics",
  title,
  note,
  columns = 2,
  distributions,
  labels,
  kinds,
  valueLabels,
  categoryLabels,
  labelKinds,
}: {
  eyebrow?: string;
  title: string;
  note?: string;
  columns?: 2 | 3;
  distributions: AdminDistribution[][];
  labels: string[];
  kinds: AdminChartKind[];
  valueLabels: string[];
  categoryLabels: string[];
  labelKinds: AdminChartLabelKind[];
}) {
  return (
    <section className="admin-analytics-section" aria-labelledby={`section-${title}`}>
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`section-${title}`}>{title}</h2>
        </div>
        {note ? <span className="admin-analytics-note">{note}</span> : null}
      </div>
      <div className={`admin-analytics-grid${columns === 3 ? " admin-analytics-grid-3" : ""}`}>
        {distributions.map((values, index) => (
          <DistributionCard
            key={labels[index] ?? index}
            title={labels[index] ?? "Distribution"}
            values={values}
            kind={kinds[index] ?? "bar"}
            valueLabel={valueLabels[index] ?? "Values"}
            categoryLabel={categoryLabels[index] ?? "Category"}
            labelKind={labelKinds[index] ?? "default"}
          />
        ))}
      </div>
    </section>
  );
}

function DistributionCard({
  title,
  values,
  kind,
  valueLabel,
  categoryLabel,
  labelKind = "default",
}: {
  title: string;
  values: AdminDistribution[];
  kind: AdminChartKind;
  valueLabel: string;
  categoryLabel: string;
  labelKind?: AdminChartLabelKind | undefined;
}) {
  return (
    <Card className="admin-distribution-card">
      <h3>{title}</h3>
      <AdminAnalyticsChart
        title={title}
        values={values}
        kind={kind}
        valueLabel={valueLabel}
        categoryLabel={categoryLabel}
        labelKind={labelKind}
      />
    </Card>
  );
}

function MetricCard({
  label,
  value,
  hint,
  tone = "green",
  icon,
}: {
  label: string;
  value: number;
  hint?: string;
  tone?: "green" | "teal" | "blue" | "amber";
  icon: ReactNode;
}) {
  return (
    <Card className={`admin-metric-card admin-metric-tone-${tone}`}>
      <span className="admin-metric-icon">{icon}</span>
      <span className="admin-metric-label">{label}</span>
      <strong>{value}</strong>
      {hint ? <small className="admin-metric-hint">{hint}</small> : null}
    </Card>
  );
}

function formatSnapshotPrice(transaction: AdminTransaction) {
  return formatListingPrice({
    price_type: transaction.price_type_snapshot ?? "hidden",
    price: transaction.price_snapshot,
    price_min: transaction.price_min_snapshot,
    price_max: transaction.price_max_snapshot,
  });
}

const ADMIN_TABLE_PAGE_SIZE = 10;

function usePagination<T>(items: T[], pageSize: number, resetKey: string) {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, currentPage, pageSize]);

  return {
    page: currentPage,
    totalPages,
    pagedItems,
    setPage,
  };
}

function buildPageNumbers(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const pages = new Set<number>([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const sorted = [...pages].filter((n) => n >= 1 && n <= totalPages).sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const value = sorted[i];
    const prev = sorted[i - 1];
    if (prev !== undefined && value - prev > 1) {
      result.push("ellipsis");
    }
    result.push(value);
  }
  return result;
}

function AdminPagination({
  label,
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: {
  label: string;
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}) {
  if (totalItems <= pageSize) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);
  const pageItems = buildPageNumbers(page, totalPages);

  return (
    <nav className="admin-pagination" aria-label={label}>
      <p className="admin-pagination-summary" aria-live="polite">
        Showing <strong>{start}–{end}</strong> of <strong>{totalItems}</strong>
      </p>
      <div className="admin-pagination-controls">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft aria-hidden="true" /> Previous
        </Button>
        <div className="admin-pagination-pages">
          {pageItems.map((entry, index) =>
            entry === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="admin-pagination-ellipsis" aria-hidden="true">
                …
              </span>
            ) : (
              <Button
                key={entry}
                type="button"
                variant="outline"
                size="sm"
                className={entry === page ? "is-active" : undefined}
                aria-label={`Page ${entry}`}
                aria-current={entry === page ? "page" : undefined}
                onClick={() => onPageChange(entry)}
              >
                {entry}
              </Button>
            ),
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

function TransactionMonitoring({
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
    () => new Map(users.map((user) => [user.user_id, `${user.first_name} ${user.last_name}`.trim()])),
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
          <p>Search the full purchase flow, including participants, pricing snapshots, and status.</p>
        </div>
        <div className="admin-count-badge" aria-live="polite">
          Showing <strong>{visibleTransactions.length}</strong> of{" "}
          <strong>{transactions.length}</strong>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-strip" role="group" aria-label="Quick transaction status filters">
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
                <td>
                  <div className="admin-tx-id-cell">
                    <code>{transaction.id.slice(0, 8)}…</code>
                    <button
                      type="button"
                      className="admin-copy-id-btn"
                      aria-label={`Copy transaction ID ${transaction.id}`}
                      onClick={() => void copyTransactionId(transaction.id)}
                    >
                      {copiedId === transaction.id ? (
                        <Check aria-hidden="true" size={12} className="text-primary" />
                      ) : (
                        <Copy aria-hidden="true" size={12} />
                      )}
                    </button>
                  </div>
                </td>
                <td className="admin-tx-item-cell">
                  <strong>
                    {listingNames.get(transaction.listing_id) ??
                      transaction.listing_title_snapshot ??
                      "Listing unavailable"}
                  </strong>
                  {transaction.cancellation_reason ? (
                    <small>Reason: {transaction.cancellation_reason}</small>
                  ) : null}
                </td>
                <td className="font-semibold text-primary">
                  {formatSnapshotPrice(transaction)}
                </td>
                <td>{userNames.get(transaction.buyer_id) ?? "Unknown"}</td>
                <td>{userNames.get(transaction.seller_id) ?? "Unknown"}</td>
                <td>
                  <StatusPill status={transaction.status} label={transaction.status} />
                </td>
                <td>{shortDate(transaction.created_at)}</td>
                <td>{shortDate(transaction.updated_at)}</td>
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

function ReportsCenter({
  reports,
  users,
  listings,
  onAction,
  reviewReport,
}: {
  reports: AdminReport[];
  users: AdminUser[];
  listings: AdminListing[];
  onAction: (action: () => Promise<unknown>, successMessage?: string) => Promise<void>;
  reviewReport: ReviewReport;
}) {
  const [status, setStatus] = useState("open");
  const [search, setSearch] = useState("");
  const [previewListing, setPreviewListing] = useState<AdminListing | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.user_id, u])), [users]);
  const listingMap = useMemo(() => new Map(listings.map((l) => [l.id, l])), [listings]);

  const counts = useMemo(
    () => ({
      open: reports.filter((r) => r.status === "open").length,
      reviewed: reports.filter((r) => r.status === "reviewed").length,
      dismissed: reports.filter((r) => r.status === "dismissed").length,
      all: reports.length,
    }),
    [reports],
  );

  const visibleReports = useMemo(() => {
    const query = search.trim().toLowerCase();
    return reports.filter((report) => {
      if (status !== "all" && report.status !== status) return false;
      if (!query) return true;
      const reportedUser = report.reported_user_id ? userMap.get(report.reported_user_id) : null;
      const reporter = userMap.get(report.reporter_id);
      const listing = report.listing_id ? listingMap.get(report.listing_id) : null;
      const haystack = `${report.reason} ${report.details ?? ""} ${
        reportedUser ? `${reportedUser.first_name} ${reportedUser.last_name} ${reportedUser.email}` : ""
      } ${reporter ? `${reporter.first_name} ${reporter.last_name}` : ""} ${
        listing?.title ?? ""
      }`.toLowerCase();
      return haystack.includes(query);
    });
  }, [reports, status, search, userMap, listingMap]);

  const {
    page,
    totalPages,
    pagedItems: paginatedReports,
    setPage,
  } = usePagination(
    visibleReports,
    ADMIN_TABLE_PAGE_SIZE,
    `${status}::${search.trim().toLowerCase()}`,
  );

  const previewSeller = previewListing ? userMap.get(previewListing.seller_id) : undefined;

  return (
    <section className="admin-table-section" aria-labelledby="reports-center-heading">
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">SAFETY &amp; TRUST</p>
          <h2 id="reports-center-heading">Reports &amp; violations center</h2>
          <p>Review unresolved cases, inspect reported targets, and record decisions.</p>
        </div>
        <div className="admin-count-badge" aria-live="polite">
          Showing <strong>{visibleReports.length}</strong> of <strong>{reports.length}</strong>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-strip" role="group" aria-label="Quick report status filters">
          {(
            [
              { id: "open", label: "Open", count: counts.open },
              { id: "reviewed", label: "Reviewed", count: counts.reviewed },
              { id: "dismissed", label: "Dismissed", count: counts.dismissed },
              { id: "all", label: "All reports", count: counts.all },
            ] as const
          ).map((chip) => {
            const active = status === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                className={`admin-filter-chip${active ? " is-active" : ""}${
                  chip.id === "open" && chip.count > 0 ? " is-warn" : ""
                }`}
                aria-pressed={active}
                onClick={() => setStatus(chip.id)}
              >
                <span>{chip.label}</span>
                <span className="admin-filter-chip-count">{chip.count}</span>
              </button>
            );
          })}
        </div>

        <div className="admin-filter-row admin-filter-row-reports">
          <Label>
            Search reports
            <div className="admin-search-input-wrap">
              <Search aria-hidden="true" className="admin-search-icon" />
              <Input
                aria-label="Search reports"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Violation reason, details, user, or listing"
                className="admin-search-input"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear report search"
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
              aria-label="Filter reports by status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="open">Open</option>
              <option value="reviewed">Reviewed</option>
              <option value="dismissed">Dismissed</option>
              <option value="all">All reports</option>
            </select>
          </Label>
        </div>
      </div>

      <div className="admin-record-list">
        {paginatedReports.length ? (
          paginatedReports.map((report) => {
            const reportedUser = report.reported_user_id
              ? userMap.get(report.reported_user_id)
              : null;
            const reporter = userMap.get(report.reporter_id);
            const targetListing = report.listing_id ? listingMap.get(report.listing_id) : null;
            const targetKind = report.listing_id
              ? "Listing report"
              : report.reported_user_id
                ? "User report"
                : "Community report";

            return (
              <Card
                key={report.id}
                className={`admin-report-card${report.status === "open" ? " is-open" : ""}`}
              >
                <div className="admin-report-card-body">
                  <div className="admin-report-card-top">
                    <div className="admin-report-badges">
                      <StatusPill status={report.status} label={report.status} />
                      <span className="admin-meta-tag">
                        <Flag aria-hidden="true" size={11} className="inline mr-1" />
                        {targetKind}
                      </span>
                    </div>
                    <span className="admin-record-timestamp">
                      <Calendar aria-hidden="true" size={13} />
                      {shortDate(report.created_at)}
                    </span>
                  </div>

                  <strong className="admin-report-reason">{report.reason}</strong>
                  <p className="admin-report-details">
                    {report.details || "No additional details provided."}
                  </p>
                  {report.attachments?.length ? <ReportEvidence reportId={report.id} /> : null}

                  <div className="admin-report-context">
                    {targetListing ? (
                      <span className="admin-report-target-chip">
                        <Package aria-hidden="true" size={13} />
                        Listing: <strong>{targetListing.title}</strong>
                      </span>
                    ) : null}
                    {reportedUser ? (
                      <span className="admin-report-target-chip">
                        <UserRound aria-hidden="true" size={13} />
                        Reported account:{" "}
                        <strong>
                          {reportedUser.first_name} {reportedUser.last_name}
                        </strong>
                      </span>
                    ) : null}
                    {reporter ? (
                      <span className="admin-report-target-chip">
                        <ArrowRight aria-hidden="true" size={13} />
                        Submitted by {reporter.first_name} {reporter.last_name}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="admin-record-actions">
                  {targetListing ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setPreviewListing(targetListing)}
                    >
                      <Eye aria-hidden="true" /> Preview listing
                    </Button>
                  ) : null}
                  {report.status === "open" ? (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="admin-btn-restore"
                        onClick={() =>
                          void onAction(
                            () => reviewReport({ id: report.id, status: "reviewed" }),
                            "Report marked as reviewed.",
                          )
                        }
                      >
                        <CheckCircle2 aria-hidden="true" /> Mark reviewed
                      </Button>
                      <ConfirmAction
                        description="Dismiss this report? It will be closed without action."
                        confirmLabel="Dismiss report"
                        onConfirm={() =>
                          onAction(
                            () => reviewReport({ id: report.id, status: "dismissed" }),
                            "Report dismissed.",
                          )
                        }
                      >
                        <Button type="button" variant="outline" size="sm" className="admin-btn-ban">
                          <XCircle aria-hidden="true" /> Dismiss
                        </Button>
                      </ConfirmAction>
                    </>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void onAction(
                          () => reviewReport({ id: report.id, status: "open" }),
                          "Report reopened.",
                        )
                      }
                    >
                      <RotateCcw aria-hidden="true" /> Reopen
                    </Button>
                  )}
                </div>
              </Card>
            );
          })
        ) : (
          <Card className="admin-empty-card">No reports in this view.</Card>
        )}
      </div>

      <AdminPagination
        label="Reports & violations center pagination"
        page={page}
        totalPages={totalPages}
        totalItems={visibleReports.length}
        pageSize={ADMIN_TABLE_PAGE_SIZE}
        onPageChange={setPage}
      />

      <AdminListingPreview
        listing={previewListing}
        sellerName={
          previewSeller ? `${previewSeller.first_name} ${previewSeller.last_name}`.trim() : undefined
        }
        sellerSchool={previewSeller?.school ?? null}
        onClose={() => setPreviewListing(null)}
      />
    </section>
  );
}

function ReportEvidence({ reportId }: { reportId: string }) {
  const [urls, setUrls] = useState<{ path: string; url: string }[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let active = true;
    void camfleaApi
      .reportEvidence(reportId)
      .then((result) => {
        if (!active) return;
        setUrls(result.urls);
        setState("ready");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, [reportId]);

  if (state === "loading") return <p className="text-sm text-muted-foreground">Loading evidence…</p>;
  if (state === "error") return <p className="text-sm text-destructive">Evidence is unavailable.</p>;
  if (!urls.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2" aria-label="Report evidence">
      {urls.map(({ path, url }) => (
        <a key={path} href={url} target="_blank" rel="noreferrer" className="block">
          <img src={url} alt="Report evidence" className="h-16 w-16 rounded-lg border object-cover" />
        </a>
      ))}
    </div>
  );
}

function shortDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" }).format(new Date(value));
}

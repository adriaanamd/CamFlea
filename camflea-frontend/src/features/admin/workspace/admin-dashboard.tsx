import { AlertCircle, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { DashboardOverview } from "@/features/admin/overview/admin-overview";
import { ReportsCenter } from "@/features/admin/reports/admin-reports";
import { TransactionMonitoring } from "@/features/admin/transactions/admin-transactions";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  adminDeleteListing,
  adminSetAccountStatus,
  adminSetListingFlags,
  adminWarnUser,
  loadAdminWorkspace,
  type AdminWorkspaceData,
} from "@/features/admin/workspace/admin-actions";
import { AdminItemManagement } from "@/features/admin/listings/admin-item-management";
import { AdminUserManagement } from "@/features/admin/users/admin-user-management";
import { reviewAdminReport } from "@/features/admin/reports/report-actions";
import { showSuccessToast } from "@/lib/notifications";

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

const TAB_META: Record<AdminTab, { eyebrow: string; title: string; subtitle: string }> = {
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
              Synced {new Intl.DateTimeFormat("en-PH", { timeStyle: "short" }).format(lastUpdated)}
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

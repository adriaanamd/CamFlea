import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Eye,
  Flag,
  Package,
  RotateCcw,
  Search,
  UserRound,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ConfirmAction } from "@/components/feedback/confirm-action";
import { StatusPill } from "@/components/feedback/status-pill";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminListing, AdminReport, AdminUser } from "@/features/admin/workspace/admin-dashboard-data";
import { AdminListingPreview } from "@/features/admin/listings/admin-listing-preview";
import { camfleaApi } from "@/lib/camflea-api";

import {
  ADMIN_TABLE_PAGE_SIZE,
  AdminPagination,
  shortDate,
  usePagination,
} from "@/features/admin/shared/admin-pagination";
type ReviewReport = (input: {
  id: string;
  status: "open" | "reviewed" | "dismissed";
}) => Promise<{ id: string }>;
export function ReportsCenter({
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
        reportedUser
          ? `${reportedUser.first_name} ${reportedUser.last_name} ${reportedUser.email}`
          : ""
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
          previewSeller
            ? `${previewSeller.first_name} ${previewSeller.last_name}`.trim()
            : undefined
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

  if (state === "loading")
    return <p className="text-sm text-muted-foreground">Loading evidence…</p>;
  if (state === "error")
    return <p className="text-sm text-destructive">Evidence is unavailable.</p>;
  if (!urls.length) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2" aria-label="Report evidence">
      {urls.map(({ path, url }) => (
        <a key={path} href={url} target="_blank" rel="noreferrer" className="block">
          <img
            src={url}
            alt="Report evidence"
            className="h-16 w-16 rounded-lg border object-cover"
          />
        </a>
      ))}
    </div>
  );
}

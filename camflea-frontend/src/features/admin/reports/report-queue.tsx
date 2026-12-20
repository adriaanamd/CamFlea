import { useEffect, useState } from "react";
import { AlertCircle, Calendar, Check, Flag, ShieldCheck } from "lucide-react";

import { StatusPill } from "@/components/feedback/status-pill";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  loadAdminReports,
  reportQueuePageSize,
  reviewAdminReport,
  type ReportQueueFilters,
} from "@/features/admin/reports/report-actions";
import type { Tables } from "@/integrations/supabase/types";

export type ReportQueueRecord = Pick<
  Tables<"marketplace_reports">,
  "id" | "reason" | "details" | "status" | "created_at" | "listing_id" | "reported_user_id"
>;

type LoadReports = (filters: ReportQueueFilters) => Promise<ReportQueueRecord[]>;
type ReviewReport = (id: string) => Promise<{ id: string }>;

const defaultLoadReports: LoadReports = (filters) => loadAdminReports(filters);
const defaultReviewReport: ReviewReport = (id) => reviewAdminReport({ id, status: "reviewed" });

function reportTarget(report: ReportQueueRecord) {
  if (report.listing_id) return "Listing report";
  if (report.reported_user_id) return "User report";
  return "Community report";
}

export function AdminReportQueue({
  loadReports = defaultLoadReports,
  reviewReport = defaultReviewReport,
}: {
  loadReports?: LoadReports;
  reviewReport?: ReviewReport;
}) {
  const [status, setStatus] = useState<ReportQueueFilters["status"]>("open");
  const [page, setPage] = useState(0);
  const [reports, setReports] = useState<ReportQueueRecord[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void loadReports({ status, page })
      .then((rows) => {
        if (!active) return;
        setReports((current) => (page === 0 ? rows : [...current, ...rows]));
        setHasMore(rows.length === reportQueuePageSize);
      })
      .catch(() => {
        if (active)
          setError("Unable to load community reports. Your staff access may have changed.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadReports, page, refreshKey, status]);

  async function markReviewed(id: string) {
    setReviewingId(id);
    setError(null);
    setNotice(null);
    try {
      await reviewReport(id);
      setReports((current) =>
        status === "open"
          ? current.filter((report) => report.id !== id)
          : current.map((report) =>
              report.id === id ? { ...report, status: "reviewed" } : report,
            ),
      );
      setNotice("Report marked as reviewed.");
    } catch {
      setError("Could not mark this report as reviewed. It may have already changed.");
    } finally {
      setReviewingId(null);
    }
  }

  return (
    <section className="admin-report-page content-view">
      <header className="admin-report-header page-heading">
        <div className="admin-report-header-icon" aria-hidden="true">
          <ShieldCheck size={24} />
        </div>
        <div>
          <p className="eyebrow">CamFlea safety desk</p>
          <h1 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">
            Community reports
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Review reports from students and record a decision for the community.
          </p>
        </div>
      </header>

      <section className="admin-table-section space-y-4" aria-labelledby="report-list-heading">
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">MODERATION QUEUE</p>
            <h2 id="report-list-heading">Report queue</h2>
            <p>Only report details needed for review are shown.</p>
          </div>
          <div className="grid gap-1.5 min-w-[170px]">
            <Label htmlFor="report-status" className="text-xs font-bold text-muted-foreground">
              Filter by status
            </Label>
            <select
              id="report-status"
              value={status}
              onChange={(event) => {
                setReports([]);
                setHasMore(false);
                setPage(0);
                setStatus(event.target.value as ReportQueueFilters["status"]);
              }}
              className="min-h-11 rounded-lg border border-input bg-background px-3 text-base font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-10 lg:text-sm"
            >
              <option value="open">Open</option>
              <option value="reviewed">Reviewed</option>
              <option value="all">All reports</option>
            </select>
          </div>
        </div>

        {error ? (
          <div className="admin-alert" role="alert">
            <span>
              <AlertCircle aria-hidden="true" className="size-4" />
              {error}
            </span>
            <Button type="button" variant="outline" onClick={() => setRefreshKey((key) => key + 1)}>
              Retry
            </Button>
          </div>
        ) : null}
        {notice ? (
          <p role="status" className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-2.5 text-sm font-medium text-primary">
            {notice}
          </p>
        ) : null}
        {loading && reports.length === 0 ? <p role="status">Loading community reports…</p> : null}

        {!loading && !error && reports.length === 0 ? (
          <Card className="admin-empty-card">No reports in this view.</Card>
        ) : null}

        <div className="admin-record-list">
          {reports.map((report) => (
            <Card
              key={report.id}
              className={`admin-report-card${report.status === "open" ? " is-open" : ""}`}
            >
              <article className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start w-full">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={report.status} label={report.status} />
                    <span className="admin-meta-tag">
                      <Flag aria-hidden="true" size={11} className="inline mr-1" />
                      {reportTarget(report)}
                    </span>
                  </div>
                  <h3 className="break-words text-base font-semibold text-foreground">
                    {report.reason}
                  </h3>
                  {report.details ? (
                    <p className="break-words whitespace-pre-wrap text-sm text-muted-foreground">
                      {report.details}
                    </p>
                  ) : (
                    <p className="text-sm text-muted-foreground">No additional details provided.</p>
                  )}
                  <time
                    className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
                    dateTime={report.created_at}
                  >
                    <Calendar aria-hidden="true" size={12} />
                    {new Intl.DateTimeFormat("en-PH", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(report.created_at))}
                  </time>
                </div>
                {report.status === "open" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="admin-btn-restore shrink-0"
                    disabled={reviewingId !== null}
                    onClick={() => void markReviewed(report.id)}
                  >
                    <Check aria-hidden="true" />
                    {reviewingId === report.id ? "Saving…" : "Mark reviewed"}
                  </Button>
                ) : null}
              </article>
            </Card>
          ))}
        </div>

        {hasMore ? (
          <div className="flex justify-center pt-2">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => setPage((current) => current + 1)}
            >
              {loading ? "Loading…" : "Load more reports"}
            </Button>
          </div>
        ) : null}
        {loading && reports.length > 0 ? (
          <p role="status" className="text-center text-sm text-muted-foreground">
            Loading more reports…
          </p>
        ) : null}
      </section>
    </section>
  );
}

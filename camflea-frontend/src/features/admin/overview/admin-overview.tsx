import { ArrowRight, Check, Pin, ShieldCheck, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { type AdminWorkspaceData } from "@/features/admin/workspace/admin-actions";
import {
  AdminAnalyticsChart,
  type AdminChartKind,
  type AdminChartLabelKind,
} from "@/features/admin/overview/admin-analytics-chart";
import type { AdminDistribution } from "@/features/admin/workspace/admin-dashboard-data";

export function DashboardOverview({ data }: { data: AdminWorkspaceData }) {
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
        <a
          href="/admin/reports"
          className={`admin-triage-link${openReports > 0 ? " is-urgent" : ""}`}
        >
          <span className="admin-triage-meta">
            <strong>Reports queue</strong>
            <small>{openReports > 0 ? `${openReports} open case(s)` : "Queue clear"}</small>
          </span>
          <ArrowRight aria-hidden="true" size={15} />
        </a>
        <a
          href="/admin/users"
          className={`admin-triage-link${flaggedUsers > 0 ? " is-urgent" : ""}`}
        >
          <span className="admin-triage-meta">
            <strong>Account moderation</strong>
            <small>
              {flaggedUsers > 0 ? `${flaggedUsers} restricted / banned` : "No active flags"}
            </small>
          </span>
          <ArrowRight aria-hidden="true" size={15} />
        </a>
        <a href="/admin/items" className="admin-triage-link">
          <span className="admin-triage-meta">
            <strong>Listing inventory</strong>
            <small>
              {pinnedItems} pinned · {availableItems} live
            </small>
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

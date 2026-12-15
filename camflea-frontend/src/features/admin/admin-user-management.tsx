import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Calendar,
  CircleAlert,
  Clock,
  Eye,
  GraduationCap,
  Mail,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

import { ConfirmAction } from "@/components/confirm-action";
import { StatusPill } from "@/components/status-pill";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminUser } from "@/features/admin/admin-dashboard-data";
import { RestrictUserAction } from "@/features/admin/restrict-user-action";

type AdminUserAction = (action: () => Promise<unknown>, successMessage?: string) => Promise<void>;
type WarnUser = (input: { userId: string; reason?: string }) => Promise<{ warningCount: number }>;
type SetAccountStatus = (input: {
  userId: string;
  status: "active" | "restricted" | "banned";
  reason?: string;
  restrictionExpiresAt?: string | null;
}) => Promise<{ success: boolean }>;

type UserSort = "recent" | "warnings" | "reports" | "listings" | "name";

function countLabel(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium" }).format(new Date(value));
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(value),
  );
}

function getInitials(firstName: string, lastName: string) {
  const first = firstName.trim().charAt(0).toUpperCase();
  const last = lastName.trim().charAt(0).toUpperCase();
  return `${first}${last}` || "U";
}

function isHttpUrl(value: string | null | undefined) {
  return Boolean(value && /^https?:\/\//i.test(value));
}

export function AdminUserManagement({
  users,
  onAction,
  warnUser,
  setAccountStatus,
}: {
  users: AdminUser[];
  onAction: AdminUserAction;
  warnUser: WarnUser;
  setAccountStatus: SetAccountStatus;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [school, setSchool] = useState("all");
  const [sortBy, setSortBy] = useState<UserSort>("recent");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);

  const schools = useMemo(
    () =>
      [
        ...new Set(users.map((user) => user.school).filter((value): value is string => Boolean(value))),
      ].sort(),
    [users],
  );

  const counts = useMemo(
    () => ({
      all: users.length,
      active: users.filter((u) => u.status === "active").length,
      warned: users.filter((u) => u.warning_count > 0).length,
      restricted: users.filter((u) => u.status === "restricted").length,
      banned: users.filter((u) => u.status === "banned").length,
    }),
    [users],
  );

  const visibleUsers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = users.filter((user) => {
      const haystack =
        `${user.first_name} ${user.last_name} ${user.email} ${user.school ?? ""} ${user.program ?? ""}`.toLowerCase();
      return (
        (!query || haystack.includes(query)) &&
        (status === "all" || (status === "warned" ? user.warning_count > 0 : user.status === status)) &&
        (school === "all" || user.school === school)
      );
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "warnings") {
        return b.warning_count - a.warning_count || b.report_count - a.report_count;
      }
      if (sortBy === "reports") {
        return b.report_count - a.report_count || b.warning_count - a.warning_count;
      }
      if (sortBy === "listings") {
        return b.listing_count - a.listing_count || b.transaction_count - a.transaction_count;
      }
      if (sortBy === "name") {
        return `${a.first_name} ${a.last_name}`.localeCompare(`${b.first_name} ${b.last_name}`);
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [users, search, status, school, sortBy]);

  const hasFilters = Boolean(search.trim()) || status !== "all" || school !== "all";

  const statusChips = [
    { id: "all", label: "All accounts", count: counts.all },
    { id: "active", label: "Active", count: counts.active },
    { id: "warned", label: "Warned", count: counts.warned },
    { id: "restricted", label: "Restricted", count: counts.restricted },
    { id: "banned", label: "Banned", count: counts.banned },
  ] as const;

  return (
    <section className="admin-table-section" aria-labelledby="user-management-heading">
      <div className="admin-section-heading">
        <div>
          <p className="eyebrow">USER DIRECTORY &amp; MODERATION</p>
          <h2 id="user-management-heading">User management</h2>
          <p>Search student accounts, inspect marketplace activity, and apply audited moderation actions.</p>
        </div>
        <div className="admin-count-badge" aria-live="polite">
          Showing <strong>{visibleUsers.length}</strong> of <strong>{users.length}</strong>
        </div>
      </div>

      <div className="admin-toolbar">
        <div className="admin-chip-strip" role="group" aria-label="Quick status filters">
          {statusChips.map((chip) => {
            const active = status === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                className={`admin-filter-chip${active ? " is-active" : ""}${
                  chip.id === "banned" && chip.count > 0 ? " is-danger" : ""
                }${chip.id === "restricted" && chip.count > 0 ? " is-warn" : ""}`}
                aria-pressed={active}
                onClick={() => setStatus(chip.id)}
              >
                <span>{chip.label}</span>
                <span className="admin-filter-chip-count">{chip.count}</span>
              </button>
            );
          })}
        </div>

        <div className="admin-filter-row admin-filter-row-4">
          <Label>
            Search users
            <div className="admin-search-input-wrap">
              <Search aria-hidden="true" className="admin-search-icon" />
              <Input
                aria-label="Search users"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Name, email, school, or program"
                className="admin-search-input"
              />
              {search ? (
                <button
                  type="button"
                  aria-label="Clear user search"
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
              aria-label="Filter users by status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="restricted">Restricted</option>
              <option value="banned">Banned</option>
              <option value="warned">Warned</option>
            </select>
          </Label>
          <Label>
            School
            <select
              aria-label="Filter users by school"
              value={school}
              onChange={(event) => setSchool(event.target.value)}
            >
              <option value="all">All schools</option>
              {schools.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </Label>
          <Label>
            Sort by
            <select
              aria-label="Sort users"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as UserSort)}
            >
              <option value="recent">Recently joined</option>
              <option value="warnings">Most warnings</option>
              <option value="reports">Most reports</option>
              <option value="listings">Most listings</option>
              <option value="name">Name (A–Z)</option>
            </select>
          </Label>
        </div>

        {hasFilters ? (
          <div className="admin-active-filters-bar">
            <span>
              Filtered results: <strong>{visibleUsers.length}</strong>{" "}
              {visibleUsers.length === 1 ? "account" : "accounts"}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatus("all");
                setSchool("all");
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : null}
      </div>

      <div className="admin-record-list">
        {visibleUsers.length ? (
          visibleUsers.map((user) => (
            <AdminUserRecord
              key={user.user_id}
              user={user}
              onAction={onAction}
              warnUser={warnUser}
              setAccountStatus={setAccountStatus}
              onInspect={setSelectedUser}
            />
          ))
        ) : (
          <Card className="admin-empty-card">No users match these filters.</Card>
        )}
      </div>

      <AdminUserDetailDialog
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
        onAction={onAction}
        warnUser={warnUser}
        setAccountStatus={setAccountStatus}
      />
    </section>
  );
}

function AdminUserRecord({
  user,
  onAction,
  warnUser,
  setAccountStatus,
  onInspect,
}: {
  user: AdminUser;
  onAction: AdminUserAction;
  warnUser: WarnUser;
  setAccountStatus: SetAccountStatus;
  onInspect: (user: AdminUser) => void;
}) {
  const isBanned = user.status === "banned";
  const isRestricted = user.status === "restricted";
  const nextStatus = isRestricted ? "active" : "restricted";
  const fullName = `${user.first_name} ${user.last_name}`.trim();

  return (
    <Card
      className={`admin-user-card${isBanned ? " is-banned" : isRestricted ? " is-restricted" : ""}`}
    >
      <div className="admin-user-card-header">
        <div className="admin-user-identity">
          <div
            className={`admin-avatar${isBanned ? " is-banned" : isRestricted ? " is-restricted" : ""}`}
            aria-hidden="true"
          >
            {isHttpUrl(user.profile_image) ? (
              <img src={user.profile_image ?? undefined} alt="" />
            ) : (
              <span>{getInitials(user.first_name, user.last_name)}</span>
            )}
          </div>
          <div className="admin-user-identity-text">
            <div className="admin-user-name-row">
              <strong>{fullName}</strong>
              <StatusPill status={user.status} label={user.status} />
              {user.warning_count > 0 ? (
                <span className="admin-flag-badge admin-flag-badge-warn">
                  <AlertTriangle aria-hidden="true" size={12} />
                  {countLabel(user.warning_count, "warning")}
                </span>
              ) : null}
              {user.report_count > 0 ? (
                <span className="admin-flag-badge admin-flag-badge-danger">
                  <ShieldAlert aria-hidden="true" size={12} />
                  {countLabel(user.report_count, "report")}
                </span>
              ) : null}
            </div>
            <div className="admin-user-meta-line">
              <span>
                <Mail aria-hidden="true" size={13} />
                {user.email}
              </span>
              <span>
                <GraduationCap aria-hidden="true" size={13} />
                {user.school || "School not provided"} · {user.program || "Program not provided"}
                {user.year_level ? ` · ${user.year_level}` : ""}
              </span>
            </div>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="admin-inspect-btn"
          aria-label={`Inspect ${fullName}`}
          onClick={() => onInspect(user)}
        >
          <Eye aria-hidden="true" size={15} />
          Details
        </Button>
      </div>

      {(isRestricted || isBanned) && (user.reason || user.restriction_expires_at) ? (
        <div className={`admin-moderation-callout${isBanned ? " is-banned" : " is-restricted"}`}>
          <Clock aria-hidden="true" size={14} />
          <div>
            <strong>{isBanned ? "Account banned" : "Account restricted"}</strong>
            {user.reason ? <span> — {user.reason}</span> : null}
            {isRestricted ? (
              <small>
                {user.restriction_expires_at
                  ? `Expires ${formatDateTime(user.restriction_expires_at)}`
                  : "Indefinite duration"}
              </small>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="admin-user-stats" aria-label={`${user.first_name} activity statistics`}>
        <span>{countLabel(user.listing_count, "listing")}</span>
        <span>{countLabel(user.available_listing_count, "available listing")}</span>
        <span>{countLabel(user.sold_listing_count, "sold listing")}</span>
        <span>{countLabel(user.transaction_count, "transaction record")}</span>
        <span>{countLabel(user.completed_purchase_count, "completed purchase")}</span>
        <span>{countLabel(user.message_count, "message sent", "messages sent")}</span>
        <span>{countLabel(user.report_count, "report received", "reports received")}</span>
      </div>

      <div className="admin-user-card-footer">
        <span className="admin-record-timestamp">
          <Calendar aria-hidden="true" size={13} />
          Joined {formatDate(user.created_at)}
        </span>

        <div className="admin-record-actions">
          <ConfirmAction
            description={`Warn ${fullName}? This will add a moderation warning to their account.`}
            confirmLabel="Warn user"
            reasonLabel="Optional warning reason"
            onConfirm={(reason) =>
              onAction(
                () => warnUser({ userId: user.user_id, reason: reason || "Admin warning" }),
                "Warning added.",
              )
            }
          >
            <Button type="button" variant="outline" size="sm" className="admin-btn-warn">
              <CircleAlert aria-hidden="true" /> Warn
            </Button>
          </ConfirmAction>

          {!isBanned && nextStatus === "active" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="admin-btn-restore"
              onClick={() =>
                void onAction(
                  () =>
                    setAccountStatus({
                      userId: user.user_id,
                      status: nextStatus,
                      reason: `${nextStatus} by administrator`,
                      restrictionExpiresAt: null,
                    }),
                  "User restored.",
                )
              }
            >
              <RotateCcw aria-hidden="true" /> Restore
            </Button>
          ) : !isBanned ? (
            <RestrictUserAction
              userName={fullName}
              onConfirm={({ reason, restrictionExpiresAt }) =>
                onAction(
                  () =>
                    setAccountStatus({
                      userId: user.user_id,
                      status: nextStatus,
                      reason: reason || `${nextStatus} by administrator`,
                      restrictionExpiresAt,
                    }),
                  "User restricted.",
                )
              }
            >
              <Button type="button" variant="outline" size="sm" className="admin-btn-restrict">
                <Clock aria-hidden="true" /> Restrict
              </Button>
            </RestrictUserAction>
          ) : null}

          <ConfirmAction
            description={
              isBanned
                ? `Unban ${fullName}? They will be able to use CamFlea again.`
                : `Ban ${fullName}? They will be blocked from CamFlea.`
            }
            confirmLabel={isBanned ? "Unban user" : "Ban user"}
            onConfirm={() =>
              onAction(
                () =>
                  setAccountStatus({
                    userId: user.user_id,
                    status: isBanned ? "active" : "banned",
                    reason: isBanned ? "Unbanned by administrator" : "Banned by administrator",
                    restrictionExpiresAt: null,
                  }),
                isBanned ? "User unbanned successfully." : "User banned successfully.",
              )
            }
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={isBanned ? "admin-btn-restore" : "admin-btn-ban"}
            >
              {isBanned ? (
                <>
                  <ShieldCheck aria-hidden="true" /> Unban
                </>
              ) : (
                <>
                  <Ban aria-hidden="true" /> Ban
                </>
              )}
            </Button>
          </ConfirmAction>
        </div>
      </div>
    </Card>
  );
}

function AdminUserDetailDialog({
  user,
  onClose,
  onAction,
  warnUser,
  setAccountStatus,
}: {
  user: AdminUser | null;
  onClose: () => void;
  onAction: AdminUserAction;
  warnUser: WarnUser;
  setAccountStatus: SetAccountStatus;
}) {
  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-modal="true" className="admin-detail-dialog max-w-xl">
        {user ? (
          <>
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div
                  className={`admin-avatar admin-avatar-lg${
                    user.status === "banned"
                      ? " is-banned"
                      : user.status === "restricted"
                        ? " is-restricted"
                        : ""
                  }`}
                  aria-hidden="true"
                >
                  {isHttpUrl(user.profile_image) ? (
                    <img src={user.profile_image ?? undefined} alt="" />
                  ) : (
                    <span>{getInitials(user.first_name, user.last_name)}</span>
                  )}
                </div>
                <div>
                  <DialogTitle className="flex flex-wrap items-center gap-2">
                    {user.first_name} {user.last_name}
                    <StatusPill status={user.status} label={user.status} />
                  </DialogTitle>
                  <DialogDescription>{user.email}</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="admin-user-detail-body">
              <div className="admin-detail-grid">
                <div>
                  <span>School</span>
                  <strong>{user.school || "Not provided"}</strong>
                </div>
                <div>
                  <span>Program</span>
                  <strong>{user.program || "Not provided"}</strong>
                </div>
                <div>
                  <span>Year level</span>
                  <strong>{user.year_level || "Not provided"}</strong>
                </div>
                <div>
                  <span>Joined</span>
                  <strong>{formatDate(user.created_at)}</strong>
                </div>
                <div>
                  <span>Warnings</span>
                  <strong>{user.warning_count}</strong>
                </div>
                <div>
                  <span>Reports received</span>
                  <strong>{user.report_count}</strong>
                </div>
              </div>

              {user.bio ? (
                <div className="admin-detail-block">
                  <h3>Student bio</h3>
                  <p>{user.bio}</p>
                </div>
              ) : null}

              {user.reason || user.restriction_expires_at || user.status === "restricted" ? (
                <div className="admin-detail-block">
                  <h3>Latest moderation note</h3>
                  <p>{user.reason || "No reason recorded."}</p>
                  {user.status === "restricted" ? (
                    <small className="text-muted-foreground">
                      Restriction expires:{" "}
                      {user.restriction_expires_at
                        ? formatDateTime(user.restriction_expires_at)
                        : "Indefinite"}
                    </small>
                  ) : null}
                </div>
              ) : null}

              <div className="admin-detail-block">
                <h3>Marketplace footprint</h3>
                <div className="admin-user-stats">
                  <span>{countLabel(user.listing_count, "listing")}</span>
                  <span>{countLabel(user.available_listing_count, "available listing")}</span>
                  <span>{countLabel(user.sold_listing_count, "sold listing")}</span>
                  <span>{countLabel(user.transaction_count, "transaction record")}</span>
                  <span>{countLabel(user.completed_purchase_count, "completed purchase")}</span>
                  <span>{countLabel(user.message_count, "message sent", "messages sent")}</span>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 border-t border-border pt-3 sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <ConfirmAction
                  description={`Warn ${user.first_name} ${user.last_name}? This will add a moderation warning to their account.`}
                  confirmLabel="Warn user"
                  reasonLabel="Optional warning reason"
                  onConfirm={async (reason) => {
                    await onAction(
                      () => warnUser({ userId: user.user_id, reason: reason || "Admin warning" }),
                      "Warning added.",
                    );
                    onClose();
                  }}
                >
                  <Button type="button" variant="outline" size="sm" className="admin-btn-warn">
                    <CircleAlert aria-hidden="true" /> Warn
                  </Button>
                </ConfirmAction>
                {user.status === "restricted" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="admin-btn-restore"
                    onClick={async () => {
                      await onAction(
                        () =>
                          setAccountStatus({
                            userId: user.user_id,
                            status: "active",
                            reason: "Restored by administrator",
                            restrictionExpiresAt: null,
                          }),
                        "User restored.",
                      );
                      onClose();
                    }}
                  >
                    <RotateCcw aria-hidden="true" /> Restore account
                  </Button>
                ) : null}
                {user.status === "banned" ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="admin-btn-restore"
                    onClick={async () => {
                      await onAction(
                        () =>
                          setAccountStatus({
                            userId: user.user_id,
                            status: "active",
                            reason: "Unbanned by administrator",
                            restrictionExpiresAt: null,
                          }),
                        "User unbanned successfully.",
                      );
                      onClose();
                    }}
                  >
                    <ShieldCheck aria-hidden="true" /> Unban account
                  </Button>
                ) : null}
              </div>
              <DialogClose asChild>
                <Button type="button" variant="outline" size="sm">
                  Close
                </Button>
              </DialogClose>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

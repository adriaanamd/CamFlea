import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AdminUser } from "@/features/admin/workspace/admin-dashboard-data";

import {
  AdminUserDetailDialog,
  AdminUserRecord,
  type AdminUserAction,
  type SetAccountStatus,
  type WarnUser,
} from "./admin-user-record";

type UserSort = "recent" | "warnings" | "reports" | "listings" | "name";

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
        ...new Set(
          users.map((user) => user.school).filter((value): value is string => Boolean(value)),
        ),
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
        (status === "all" ||
          (status === "warned" ? user.warning_count > 0 : user.status === status)) &&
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
          <p>
            Search student accounts, inspect marketplace activity, and apply audited moderation
            actions.
          </p>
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

import {
  Bell,
  Braces,
  CircleUserRound,
  FileText,
  Flag,
  LayoutDashboard,
  Users,
  MessageCircle,
  PackageCheck,
  ReceiptText,
  Plus,
  Search,
} from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";

type NavigationProps = {
  unreadCount: number;
  isStaff: boolean;
  isAdmin?: boolean;
  variant?: "default" | "drawer";
  onNavigate?: () => void;
};

const groups = [
  {
    label: "Marketplace",
    items: [
      { to: "/browse", label: "Browse", shortLabel: "Browse", icon: Search, mobilePrimary: true },
      {
        to: "/sell",
        label: "Post item",
        shortLabel: "Sell",
        icon: Plus,
        cta: true,
        mobilePrimary: true,
      },
    ],
  },
  {
    label: "Activity",
    items: [
      {
        to: "/transactions",
        label: "Transactions",
        shortLabel: "Orders",
        icon: PackageCheck,
        mobilePrimary: true,
      },
      {
        to: "/messages",
        label: "Messages",
        shortLabel: "Chats",
        icon: MessageCircle,
        mobilePrimary: true,
      },
      {
        to: "/notifications",
        label: "Notifications",
        shortLabel: "Alerts",
        icon: Bell,
        mobilePrimary: true,
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        to: "/profile",
        label: "Profile",
        shortLabel: "Profile",
        icon: CircleUserRound,
        mobilePrimary: false,
      },
    ],
  },
] as const;

const adminGroups = [
  {
    label: "Overview",
    items: [{ to: "/admin", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard }],
  },
  {
    label: "Moderation",
    items: [
      { to: "/admin/users", label: "User Management", shortLabel: "Users", icon: Users },
      {
        to: "/admin/items",
        label: "Post & Item Management",
        shortLabel: "Items",
        icon: FileText,
      },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        to: "/admin/transactions",
        label: "Transaction Monitoring",
        shortLabel: "Orders",
        icon: ReceiptText,
      },
      {
        to: "/admin/reports",
        label: "Reports & Violations Center",
        shortLabel: "Reports",
        icon: Flag,
      },
    ],
  },
  {
    label: "Developer",
    items: [{ to: "/admin/api-docs", label: "API Documentation", shortLabel: "API", icon: Braces }],
  },
] as const;

export function Navigation({
  unreadCount,
  isStaff,
  isAdmin = false,
  variant = "default",
  onNavigate,
}: NavigationProps) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isDrawer = variant === "drawer";
  const isActiveRoute = (to: string) =>
    to === "/" || to === "/admin"
      ? pathname === to || pathname === `${to}/`
      : pathname.startsWith(to);

  if (isAdmin) {
    return (
      <nav
        aria-label={isDrawer ? "Mobile admin navigation" : "Primary navigation"}
        className={`camflea-nav${isDrawer ? " camflea-nav-drawer" : ""}`}
      >
        {adminGroups.map((group) => (
          <div
            key={group.label}
            className="camflea-nav-group"
            role="group"
            aria-label={group.label}
          >
            <span className="camflea-nav-group-label" aria-hidden="true">
              {group.label}
            </span>
            {group.items.map(({ to, label, shortLabel, icon: Icon }) => {
              const active = isActiveRoute(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`camflea-nav-link camflea-nav-link-admin${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  data-short-label={isDrawer ? undefined : shortLabel}
                  onClick={onNavigate}
                >
                  <span className="camflea-nav-icon">
                    <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
                  </span>
                  <span className="camflea-nav-text">{label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
    );
  }

  return (
    <nav
      aria-label={isDrawer ? "Mobile navigation" : "Primary navigation"}
      className={`camflea-nav${isDrawer ? " camflea-nav-drawer" : ""}`}
    >
      {groups.map((group) => (
        <div key={group.label} className="camflea-nav-group" role="group" aria-label={group.label}>
          <span className="camflea-nav-group-label" aria-hidden="true">
            {group.label}
          </span>
          {group.items.map((item) => {
            const { to, label, shortLabel, icon: Icon, mobilePrimary } = item;
            const isActive = isActiveRoute(to);
            const isCta = "cta" in item && item.cta;
            return (
              <Link
                key={to}
                to={to}
                className={`camflea-nav-link${isActive ? " is-active" : ""}${isCta ? " camflea-nav-cta" : ""}${!isDrawer && !mobilePrimary ? " camflea-nav-item-secondary" : ""}`}
                aria-current={isActive ? "page" : undefined}
                data-short-label={isDrawer ? undefined : shortLabel}
                onClick={onNavigate}
              >
                <span className="camflea-nav-icon">
                  <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
                  {label === "Notifications" && unreadCount > 0 ? (
                    <span className="camflea-nav-dot" aria-hidden="true" />
                  ) : null}
                </span>
                <span className="camflea-nav-text">{label}</span>
                {label === "Notifications" && unreadCount > 0 ? (
                  <span
                    className="camflea-nav-count"
                    aria-label={`${unreadCount} unread notifications`}
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
      {isStaff ? (
        <div className="camflea-nav-group" role="group" aria-label="Staff">
          <span className="camflea-nav-group-label" aria-hidden="true">
            Staff
          </span>
          <Link
            to="/admin"
            className={`camflea-nav-link camflea-nav-link-staff${isActiveRoute("/admin") ? " is-active" : ""}${!isDrawer ? " camflea-nav-item-secondary" : ""}`}
            aria-current={isActiveRoute("/admin") ? "page" : undefined}
            data-short-label={isDrawer ? undefined : "Admin"}
            onClick={onNavigate}
          >
            <span className="camflea-nav-icon">
              <LayoutDashboard aria-hidden="true" size={18} strokeWidth={1.8} />
            </span>
            <span className="camflea-nav-text">Admin</span>
          </Link>
        </div>
      ) : null}
    </nav>
  );
}

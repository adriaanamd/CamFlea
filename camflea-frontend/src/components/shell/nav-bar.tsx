import { ThemeSwitch } from "@/components/theme/theme-switch";
import { useState, type ReactNode } from "react";

import { LogOut, Menu } from "lucide-react";
import { Link, useNavigate } from "@tanstack/react-router";

import { ConfirmAction } from "@/components/feedback/confirm-action";
import { Navigation } from "@/components/shell/navigation";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { authClient } from "@/lib/camflea-api";

export type NavBarProps = {
  children?: ReactNode;
  user: {
    firstName: string;
    profileImage?: string | null | undefined;
    program?: string | null | undefined;
  } | null;
  unreadCount: number;
  isStaff: boolean;
  isAdmin?: boolean;
};

/** The single marketplace chrome shared by every authenticated route. */
export function NavBar({ children, user, unreadCount, isStaff, isAdmin = false }: NavBarProps) {
  const homePath = isAdmin ? "/admin" : "/browse";
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    const { error } = await authClient.signOut();
    setSigningOut(false);
    setMobileMenuOpen(false);
    if (!error) await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="camflea-shell">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-[#057a1a] focus:shadow-lg dark:focus:bg-[#192d22] dark:focus:text-[#85e58c]"
      >
        Skip to content
      </a>
      <header className="camflea-header">
        <Link
          to={homePath}
          className="camflea-brand"
          aria-label={isAdmin ? "CamFlea admin dashboard" : "CamFlea home"}
        >
          <img src="/camflea-assets/logo-white.png" alt="CamFlea" />
        </Link>
        <div className="camflea-header-title">
          <span>{isAdmin ? "Admin workspace" : "Campus marketplace"}</span>
          <strong>{isAdmin ? "Campus safety & operations." : "Good finds stay local."}</strong>
        </div>
        <div className="camflea-header-account flex items-center gap-1.5 text-white sm:gap-2">
          <ThemeSwitch />
          {user ? (
            <Link to={isAdmin ? "/admin" : "/profile"} className="camflea-account-chip">
              <img src={user.profileImage || "/camflea-assets/avatar-placeholder.png"} alt="" />
              <span>{user.firstName}</span>
            </Link>
          ) : (
            <Link to="/auth" className="camflea-login-link">
              Log in
            </Link>
          )}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="camflea-mobile-menu-btn"
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
              >
                <Menu aria-hidden="true" size={20} strokeWidth={2} />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="flex flex-col gap-4 bg-card p-5 text-foreground">
              <SheetHeader className="pr-10 text-left">
                <SheetTitle className="font-[var(--font-display)] text-xl">
                  {isAdmin ? "Admin menu" : "CamFlea menu"}
                </SheetTitle>
                <SheetDescription>
                  {user
                    ? `Signed in as ${user.firstName}`
                    : "Browse the campus marketplace or sign in."}
                </SheetDescription>
              </SheetHeader>
              {user ? (
                <div className="flex items-center gap-3 rounded-xl border bg-background p-3">
                  <img
                    src={user.profileImage || "/camflea-assets/avatar-placeholder.png"}
                    alt=""
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{user.firstName}</p>
                    <p className="text-xs text-muted-foreground">
                      {isAdmin ? "Administrator" : isStaff ? "Staff member" : "Student account"}
                    </p>
                  </div>
                </div>
              ) : (
                <Link
                  to="/auth"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 font-semibold text-primary-foreground"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Log in or sign up
                </Link>
              )}
              <Navigation
                unreadCount={unreadCount}
                isStaff={isStaff}
                isAdmin={isAdmin}
                variant="drawer"
                onNavigate={() => setMobileMenuOpen(false)}
              />
              {!isAdmin ? (
                <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 border-t pt-4 text-xs text-muted-foreground">
                  <Link
                    to="/rules"
                    className="inline-flex min-h-9 items-center hover:text-foreground"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Rules
                  </Link>
                  <Link
                    to="/terms"
                    className="inline-flex min-h-9 items-center hover:text-foreground"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Terms
                  </Link>
                  <Link
                    to="/privacy"
                    className="inline-flex min-h-9 items-center hover:text-foreground"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Privacy
                  </Link>
                </div>
              ) : null}
              {user ? (
                <ConfirmAction
                  description="Log out of CamFlea? You can sign back in at any time."
                  confirmLabel="Log out"
                  onConfirm={() => handleLogout()}
                >
                  <button
                    type="button"
                    className="camflea-nav-link camflea-drawer-logout"
                    disabled={signingOut}
                  >
                    <span className="camflea-nav-icon">
                      <LogOut aria-hidden="true" size={18} strokeWidth={1.8} />
                    </span>
                    <span className="camflea-nav-text">
                      {signingOut ? "Logging out..." : "Log out"}
                    </span>
                  </button>
                </ConfirmAction>
              ) : null}
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <div className="camflea-layout">
        <aside
          className="camflea-sidebar"
          aria-label={isAdmin ? "Admin navigation" : "Marketplace navigation"}
        >
          <div className="camflea-sidebar-label">{isAdmin ? "ADMINISTRATION" : "MARKETPLACE"}</div>
          <Navigation unreadCount={unreadCount} isStaff={isStaff} isAdmin={isAdmin} />
          {user ? (
            <ConfirmAction
              description="Log out of CamFlea? You can sign back in at any time."
              confirmLabel="Log out"
              onConfirm={() => handleLogout()}
            >
              <button
                type="button"
                className="camflea-nav-link camflea-logout"
                disabled={signingOut}
              >
                <span className="camflea-nav-icon">
                  <LogOut aria-hidden="true" size={18} strokeWidth={1.8} />
                </span>
                <span className="camflea-nav-text">
                  {signingOut ? "Logging out..." : "Log out"}
                </span>
              </button>
            </ConfirmAction>
          ) : null}
          <div className="camflea-sidebar-note">
            <strong>{isAdmin ? "Keep CamFlea safe." : "Buy a little closer."}</strong>
            <span>
              {isAdmin
                ? "Review the campus marketplace from one secure workspace."
                : "Trade useful things with people from your campus."}
            </span>
          </div>
        </aside>
        <main id="main-content" tabIndex={-1} className="camflea-main">
          {children}
        </main>
      </div>
    </div>
  );
}

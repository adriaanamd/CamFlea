import type { ReactNode } from "react";

import { AccountStatusBanner } from "@/components/account/account-status-banner";
import { NavBar } from "@/components/shell/nav-bar";
import { ProgramThemeProvider } from "@/components/theme/program-theme-provider";
import type { AccountStatusSnapshot } from "@/lib/domain/account-status";

type AppShellProps = {
  children: ReactNode;
  user: {
    firstName: string;
    profileImage?: string | null | undefined;
    program?: string | null | undefined;
  } | null;
  unreadCount: number;
  isStaff: boolean;
  isAdmin?: boolean;
  accountStatus?: AccountStatusSnapshot;
};

export function AppShell({
  children,
  user,
  unreadCount,
  isStaff,
  isAdmin = false,
  accountStatus,
}: AppShellProps) {
  return (
    <NavBar user={user} unreadCount={unreadCount} isStaff={isStaff} isAdmin={isAdmin}>
      <ProgramThemeProvider program={user?.program} />
      {accountStatus ? (
        <AccountStatusBanner
          status={accountStatus.status}
          restrictionExpiresAt={accountStatus.restrictionExpiresAt}
        />
      ) : null}
      {children}
    </NavBar>
  );
}

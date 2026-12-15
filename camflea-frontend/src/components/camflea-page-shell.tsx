import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { AccountStatusProvider } from "@/components/account-status-context";
import { BannedAccountModal } from "@/components/banned-account-modal";
import { authClient, camfleaApi, resolvePhotoUrls } from "@/lib/camflea-api";
import {
  effectiveAccountStatus,
  type AccountStatusSnapshot,
  type AccountStatus,
} from "@/lib/domain/account-status";

export type ShellData = {
  user: {
    firstName: string;
    profileImage?: string | null | undefined;
    program?: string | null | undefined;
  } | null;
  unreadCount: number;
  isStaff: boolean;
  isAdmin: boolean;
  accountStatus: AccountStatusSnapshot;
  roleCheckFailed?: boolean;
};

export async function loadShellData(): Promise<ShellData> {
  const session = await camfleaApi.session();

  if (!session.user) {
    return {
      user: null,
      unreadCount: 0,
      isStaff: false,
      isAdmin: false,
      accountStatus: {
        status: "active",
        reason: null,
        restrictionExpiresAt: null,
        warningCount: 0,
      },
    };
  }

  if (session.user.profileImage && !/^https?:/.test(session.user.profileImage)) {
    const [image] = await resolvePhotoUrls([session.user.profileImage]);
    session.user.profileImage = image ?? null;
  }
  const account = session.account;
  // Role checks must remain available if the optional moderation status RPC is temporarily unavailable.
  // Marketplace mutations still enforce account status in Supabase.
  const status = (account?.status ?? "active") as AccountStatus;
  const accountStatus: AccountStatusSnapshot = {
    status: effectiveAccountStatus(status, account?.restriction_expires_at),
    reason: account?.reason ?? null,
    restrictionExpiresAt: account?.restriction_expires_at ?? null,
    warningCount: account?.warning_count ?? 0,
  };

  return {
    user: {
      firstName: session.user.firstName,
      ...(session.user.profileImage !== undefined ? { profileImage: session.user.profileImage } : {}),
      ...(session.user.program !== undefined ? { program: session.user.program } : {}),
    },
    unreadCount: session.unreadCount,
    isStaff: session.isStaff,
    isAdmin: session.isAdmin,
    accountStatus,
    roleCheckFailed: session.roleCheckFailed,
  };
}

export function CamFleaPageShell({
  children,
  load = loadShellData,
  mode = "marketplace",
  allowSignedOut = false,
}: {
  children: ReactNode;
  load?: () => Promise<ShellData>;
  mode?: "marketplace" | "admin";
  allowSignedOut?: boolean;
}) {
  const navigate = useNavigate();
  const [state, setState] = useState<ShellData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const refreshProfile = () => { void load().then(data => { if (active) setState(data); }).catch(() => undefined); };
    window.addEventListener("camflea-profile-updated",refreshProfile);
    setLoadFailed(false);
    void load()
      .catch((): ShellData => {
        if (active) setLoadFailed(true);
        return {
          user: null,
          unreadCount: 0,
          isStaff: false,
          isAdmin: false,
          accountStatus: {
            status: "active",
            reason: null,
            restrictionExpiresAt: null,
            warningCount: 0,
          },
        };
      })
      .then((data) => {
        if (active) setState(data);
      });
    return () => {
      window.removeEventListener("camflea-profile-updated",refreshProfile);
      active = false;
    };
  }, [load]);

  const signedOut = state !== null && state.user === null && !loadFailed;
  const roleCheckFailed = state?.roleCheckFailed === true;
  const adminOnMarketplaceRoute = !roleCheckFailed && state?.isAdmin === true && mode === "marketplace";
  const studentOnAdminRoute =
    !roleCheckFailed && state !== null && state.user !== null && mode === "admin" && !state.isStaff;
  useEffect(() => {
    if (signedOut && !allowSignedOut) void navigate({ to: "/auth", replace: true });
    else if (adminOnMarketplaceRoute) void navigate({ to: "/admin", replace: true });
    else if (studentOnAdminRoute) void navigate({ to: "/browse", replace: true });
  }, [adminOnMarketplaceRoute, allowSignedOut, navigate, signedOut, studentOnAdminRoute]);

  // Marketplace routes stay signed-in by default; visitor routes may opt into guest rendering.
  if (
    !state ||
    (signedOut && !allowSignedOut) ||
    roleCheckFailed ||
    adminOnMarketplaceRoute ||
    studentOnAdminRoute
  ) {
    return (
      <div className="camflea-loading" role={roleCheckFailed ? "alert" : "status"}>
        Loading CamFlea…
      </div>
    );
  }

  async function signOutBannedUser() {
    const { error } = await authClient.signOut();
    if (!error) await navigate({ to: "/auth", replace: true });
  }

  return (
    <AccountStatusProvider value={state.accountStatus}>
      <AppShell
        user={state.user}
        unreadCount={state.unreadCount}
        isStaff={state.isStaff}
        isAdmin={state.isAdmin}
        accountStatus={state.accountStatus}
      >
        {children}
      </AppShell>
      {state.accountStatus.status === "banned" ? (
        <BannedAccountModal onSignOut={signOutBannedUser} />
      ) : null}
    </AccountStatusProvider>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";

import { AppShell } from "@/widgets/app-shell/ui/app-shell";
import { AccountStatusProvider } from "@/entities/student/ui/account-status-context";
import { BannedAccountModal } from "@/entities/student/ui/banned-account-modal";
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

const emptyShellData: ShellData = {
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

type AppSessionContextValue = {
  state: ShellData | null;
  loadFailed: boolean;
};

const AppSessionContext = createContext<AppSessionContextValue | null>(null);

export async function loadShellData(): Promise<ShellData> {
  const session = await camfleaApi.session();

  if (!session.user) return emptyShellData;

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
      ...(session.user.profileImage !== undefined
        ? { profileImage: session.user.profileImage }
        : {}),
      ...(session.user.program !== undefined ? { program: session.user.program } : {}),
    },
    unreadCount: session.unreadCount,
    isStaff: session.isStaff,
    isAdmin: session.isAdmin,
    accountStatus,
    roleCheckFailed: session.roleCheckFailed,
  };
}

export function AppSessionProvider({
  children,
  load,
}: {
  children: ReactNode;
  load?: () => Promise<ShellData>;
}) {
  const [state, setState] = useState<ShellData | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const requestId = useRef(0);
  const loadSession = load ?? loadShellData;

  const refresh = useCallback(async () => {
    const currentRequest = ++requestId.current;
    try {
      const nextState = await loadSession();
      if (currentRequest !== requestId.current) return;
      setState(nextState);
      setLoadFailed(false);
    } catch {
      if (currentRequest !== requestId.current) return;
      setLoadFailed(true);
      setState((currentState) => currentState ?? emptyShellData);
    }
  }, [loadSession]);

  useEffect(() => {
    const refreshProfile = () => void refresh();
    window.addEventListener("camflea-profile-updated", refreshProfile);
    const unsubscribe = authClient.onChange((event) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        void refresh();
      }
    });
    void refresh();
    return () => {
      window.removeEventListener("camflea-profile-updated", refreshProfile);
      unsubscribe();
      requestId.current += 1;
    };
  }, [refresh]);

  return (
    <AppSessionContext.Provider value={{ state, loadFailed }}>
      {children}
    </AppSessionContext.Provider>
  );
}

function useAppSession() {
  const context = useContext(AppSessionContext);
  if (!context) throw new Error("useAppSession must be used inside AppSessionProvider");
  return context;
}

function AppSessionBoundary({
  children,
  mode,
  allowSignedOut,
}: {
  children: ReactNode;
  mode: "marketplace" | "admin";
  allowSignedOut: boolean;
}) {
  const navigate = useNavigate();
  const { state, loadFailed } = useAppSession();
  const signedOut = state !== null && state.user === null && !loadFailed;
  const roleCheckFailed = state?.roleCheckFailed === true;
  const adminOnMarketplaceRoute =
    !roleCheckFailed && state?.isAdmin === true && mode === "marketplace";
  const studentOnAdminRoute =
    !roleCheckFailed && state !== null && state.user !== null && mode === "admin" && !state.isStaff;

  useEffect(() => {
    if (signedOut && !allowSignedOut) void navigate({ to: "/auth", replace: true });
    else if (adminOnMarketplaceRoute) void navigate({ to: "/admin", replace: true });
    else if (studentOnAdminRoute) void navigate({ to: "/browse", replace: true });
  }, [adminOnMarketplaceRoute, allowSignedOut, navigate, signedOut, studentOnAdminRoute]);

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

export function PersistentAppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const normalizedPath = pathname.replace(/\/$/, "") || "/";

  // Landing and authentication are intentionally chrome-free. Every other route
  // keeps the same shell while only its page content changes.
  if (normalizedPath === "/" || normalizedPath === "/auth") return <>{children}</>;

  return (
    <AppSessionBoundary
      mode={normalizedPath.startsWith("/admin") ? "admin" : "marketplace"}
      allowSignedOut={normalizedPath.startsWith("/students/")}
    >
      {children}
    </AppSessionBoundary>
  );
}

/** Compatibility wrapper for feature code that still needs the marketplace shell. */
export function CamFleaPageShell({
  children,
  load: _load,
  mode = "marketplace",
  allowSignedOut = false,
}: {
  children: ReactNode;
  load?: () => Promise<ShellData>;
  mode?: "marketplace" | "admin";
  allowSignedOut?: boolean;
}) {
  const existingSession = useContext(AppSessionContext);

  if (existingSession) {
    return (
      <AppSessionBoundary mode={mode} allowSignedOut={allowSignedOut}>
        {children}
      </AppSessionBoundary>
    );
  }

  return (
    <AppSessionProvider {...(_load ? { load: _load } : {})}>
      <AppSessionBoundary mode={mode} allowSignedOut={allowSignedOut}>
        {children}
      </AppSessionBoundary>
    </AppSessionProvider>
  );
}

import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { useMarketplaceData } from "@/app/marketplace-data/marketplace-data-context";
import { studentApi } from "@/entities/student";
import { authApi } from "@/features/authentication";
import { emailMfaApi } from "@/features/email-mfa";

export function useMarketplaceScreen() {
  const navigate = useNavigate();
  const { data, ensureLoaded, refresh } = useMarketplaceData();
  const [loading, setLoading] = useState(() => data === null);
  const [mfaChallengeId, setMfaChallengeId] = useState<string | null>(null);

  const loadData = useCallback(
    async (force = true) => {
      setLoading(true);
      try {
        await (force ? refresh() : ensureLoaded());
      } finally {
        setLoading(false);
      }
    },
    [ensureLoaded, refresh],
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  useEffect(() => {
    let active = true;
    async function enforceEmailMfa() {
      const current = await authApi.currentUser();
      if (!active || current.error || !current.data.user) return;
      try {
        const settings = await emailMfaApi.settings();
        if (!active || !settings.enabled || settings.verified) return;
        const challenge = await emailMfaApi.sendCode();
        if (active) setMfaChallengeId(challenge.challengeId);
      } catch {
        await authApi.signOut();
      }
    }
    void enforceEmailMfa();
    return () => {
      active = false;
    };
  }, []);

  async function navigateAfterAuth() {
    let result;
    try {
      result = await studentApi.roleRedirect();
    } catch {
      result = null;
    }
    if (result && !result.user) {
      await navigate({ to: "/browse" });
      return;
    }
    if (!result || result.roleCheckFailed) {
      toast.error("Your account is signed in, but administrator access is still being verified.");
      return;
    }
    await navigate({ to: result.isAdmin ? "/admin" : "/browse" });
  }

  function onSignOut() {
    void authApi.signOut();
    void navigate({ to: "/auth" });
  }

  return {
    data,
    loading,
    loadData,
    navigate,
    navigateAfterAuth,
    onSignOut,
    mfaChallengeId,
    setMfaChallengeId,
  };
}

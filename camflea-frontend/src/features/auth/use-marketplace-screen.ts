import { useMarketplaceData } from "@/app/marketplace-data/marketplace-data-context";
import { authClient, camfleaApi } from "@/lib/camflea-api";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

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
      const current = await authClient.currentUser();
      if (!active || current.error || !current.data.user) return;
      try {
        const settings = await authClient.emailMfaSettings();
        if (!active || !settings.enabled || settings.verified) return;
        const challenge = await authClient.sendEmailMfaCode();
        if (active) setMfaChallengeId(challenge.challengeId);
      } catch {
        await authClient.signOut();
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
      result = await camfleaApi.roleRedirect();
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

  return {
    data,
    loading,
    loadData,
    navigate,
    navigateAfterAuth,
    mfaChallengeId,
    setMfaChallengeId,
  };
}

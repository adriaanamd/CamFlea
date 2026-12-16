import { MfaChallenge } from "@/features/auth/mfa-auth";
import { authClient } from "@/lib/camflea-api";
import { toast } from "sonner";
import type { useMarketplaceScreen } from "./use-marketplace-screen";

export function MfaScreen({ screen }: { screen: ReturnType<typeof useMarketplaceScreen> }) {
  const { mfaChallengeId, setMfaChallengeId, loadData, navigateAfterAuth, navigate } = screen;
  if (mfaChallengeId) {
    return (
      <main className="auth-page">
        <section className="auth-frame">
          <div className="auth-card">
            <img src="/camflea-assets/logo.png" alt="CamFlea" className="auth-logo dark:hidden" />
            <img
              src="/camflea-assets/logo-white.png"
              alt="CamFlea"
              className="auth-logo hidden dark:block"
            />
            <p className="eyebrow">SECURE SIGN-IN</p>
            <MfaChallenge
              challengeId={mfaChallengeId}
              onVerified={() => {
                setMfaChallengeId(null);
                toast.success("Welcome back to CamFlea");
                void loadData();
                void navigateAfterAuth();
              }}
              onResend={async () => {
                const challenge = await authClient.sendEmailMfaCode();
                setMfaChallengeId(challenge.challengeId);
              }}
            />
            <button
              type="button"
              className="text-command"
              onClick={() => {
                setMfaChallengeId(null);
                void authClient.signOut();
                void navigate({ to: "/auth" });
              }}
            >
              Sign out and use a different account
            </button>
          </div>
        </section>
      </main>
    );
  }
  return null;
}

import { toast } from "sonner";
import { emailMfaApi } from "../api/email-mfa-api";
import { MfaChallenge } from "./mfa-auth";

export type MfaScreenState = {
  mfaChallengeId: string | null;
  setMfaChallengeId: (id: string | null) => void;
  loadData: (force?: boolean) => Promise<void>;
  navigateAfterAuth: () => Promise<void>;
  onSignOut: () => void;
};

export function MfaScreen({ screen }: { screen: MfaScreenState }) {
  const { mfaChallengeId, setMfaChallengeId, loadData, navigateAfterAuth, onSignOut } = screen;
  if (!mfaChallengeId) return null;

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
              const challenge = await emailMfaApi.sendCode();
              setMfaChallengeId(challenge.challengeId);
            }}
          />
          <button
            type="button"
            className="text-command"
            onClick={() => {
              setMfaChallengeId(null);
              onSignOut();
            }}
          >
            Sign out and use a different account
          </button>
        </div>
      </section>
    </main>
  );
}

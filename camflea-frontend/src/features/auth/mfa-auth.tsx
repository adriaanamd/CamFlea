import { useEffect, useState } from "react";
import { Mail, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/camflea-api";

export function MfaChallenge({
  challengeId,
  onVerified,
  onResend,
}: {
  challengeId: string;
  onVerified: () => void;
  onResend: () => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code from your email.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await authClient.verifyEmailMfaCode(challengeId, code);
      onVerified();
    } catch {
      setError("That code was not accepted. Request a new code and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setResending(true);
    setError("");
    try {
      await onResend();
      setCode("");
    } catch (resendError) {
      setError(resendError instanceof Error ? resendError.message : "Could not send a new code.");
    } finally {
      setResending(false);
    }
  }

  return (
    <section className="auth-security-panel" aria-labelledby="mfa-challenge-heading">
      <span className="auth-security-icon" aria-hidden="true">
        <Mail size={20} />
      </span>
      <h1 id="mfa-challenge-heading">Check your email</h1>
      <p className="muted-copy">
        Enter the six-digit code we sent to your verified school email to continue.
      </p>
      <form className="form-stack" onSubmit={verify}>
        <label className="field-wrap">
          <span>Email verification code</span>
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            placeholder="000000"
            className="text-center font-mono text-lg tracking-[0.35em]"
            aria-describedby={error ? "mfa-challenge-error" : undefined}
            required
          />
        </label>
        {error ? (
          <p id="mfa-challenge-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy || resending}>
          {busy ? "Verifying..." : "Verify code"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy || resending}
          onClick={() => void resend()}
        >
          {resending ? "Sending..." : "Send a new code"}
        </Button>
      </form>
    </section>
  );
}

export function MfaSecurityPanel() {
  const [enabled, setEnabled] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void authClient.emailMfaSettings().then(
      (settings) => {
        setEnabled(settings.enabled);
        setEmail(settings.email);
      },
      () => setError("Could not load email verification settings."),
    );
  }, []);

  async function changeSetting(nextEnabled: boolean) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const settings = await authClient.enableEmailMfa(nextEnabled);
      setEnabled(settings.enabled);
      setEmail(settings.email);
      setMessage(nextEnabled ? "Email verification enabled." : "Email verification disabled.");
    } catch (settingError) {
      setError(
        settingError instanceof Error ? settingError.message : "Could not update this setting.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="form-section auth-security-section" aria-labelledby="mfa-settings-heading">
      <div>
        <p className="eyebrow">ACCOUNT SECURITY</p>
        <h2 id="mfa-settings-heading">Email verification code</h2>
        <p className="form-hint">
          Require a six-digit code sent to your verified school email whenever you sign in.
        </p>
      </div>
      {enabled ? (
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <span className="member-chip">
            <ShieldCheck size={14} /> Enabled
          </span>
          <span className="break-all text-sm text-muted-foreground">
            {email ?? "Verified school email"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            disabled={busy}
            onClick={() => void changeSetting(false)}
          >
            Disable email code
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void changeSetting(true)}
        >
          Enable email code
        </Button>
      )}
      {message ? (
        <p role="status" className="text-sm text-primary">
          {message}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

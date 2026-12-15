import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/camflea-api";

export function MfaChallenge({
  factorId,
  onVerified,
}: {
  factorId: string;
  onVerified: () => void;
}) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code from your authenticator app.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: verifyError } = await authClient.verifyMfa(factorId, code);
    if (verifyError)
      setError("That code was not accepted. Check your authenticator and try again.");
    else onVerified();
    setBusy(false);
  }

  return (
    <section className="auth-security-panel" aria-labelledby="mfa-challenge-heading">
      <span className="auth-security-icon" aria-hidden="true">
        <ShieldCheck size={20} />
      </span>
      <h1 id="mfa-challenge-heading">Verify your sign-in</h1>
      <p className="muted-copy">
        Enter the six-digit code from your authenticator app to continue.
      </p>
      <form className="form-stack" onSubmit={verify}>
        <label className="field-wrap">
          <span>Authentication code</span>
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            aria-describedby={error ? "mfa-challenge-error" : undefined}
            required
          />
        </label>
        {error ? (
          <p id="mfa-challenge-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy}>
          {busy ? "Verifying..." : "Verify code"}
        </Button>
      </form>
    </section>
  );
}

export function MfaSecurityPanel() {
  const [verified, setVerified] = useState(false);
  const [setup, setSetup] = useState<{ id: string; qrCode: string; secret: string } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void authClient.listMfaFactors().then(({ data, error: factorError }) => {
      if (!factorError) setVerified(data.totp.some((factor) => factor.status === "verified"));
    });
  }, []);

  async function beginSetup() {
    setBusy(true);
    setError("");
    setMessage("");
    const { data, error: enrollError } = await authClient.enrollMfa("CamFlea authenticator");
    if (enrollError || !data?.totp) {
      setError(enrollError?.message ?? "Could not start authenticator setup.");
    } else {
      setSetup({ id: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
    }
    setBusy(false);
  }

  async function finishSetup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!setup) return;
    setBusy(true);
    setError("");
    const { error: verifyError } = await authClient.verifyMfa(setup.id, code);
    if (verifyError)
      setError("That code was not accepted. Try the current code in your authenticator app.");
    else {
      setVerified(true);
      setSetup(null);
      setCode("");
      setMessage("Authenticator app connected.");
    }
    setBusy(false);
  }

  async function removeAuthenticator() {
    const { data } = await authClient.listMfaFactors();
    const factor = data?.totp.find((item) => item.status === "verified");
    if (!factor) return;
    setBusy(true);
    setError("");
    const { error: removeError } = await authClient.unenrollMfa(factor.id);
    if (removeError) setError(removeError.message);
    else {
      setVerified(false);
      setMessage("Authenticator app removed.");
    }
    setBusy(false);
  }

  return (
    <section className="form-section auth-security-section" aria-labelledby="mfa-settings-heading">
      <div>
        <p className="eyebrow">ACCOUNT SECURITY</p>
        <h2 id="mfa-settings-heading">Authenticator app</h2>
        <p className="form-hint">
          Add a time-based code to protect your CamFlea sign-in. This is optional.
        </p>
      </div>
      {verified && !setup ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="member-chip">
            <ShieldCheck size={14} /> Connected
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => void removeAuthenticator()}
          >
            Remove authenticator
          </Button>
        </div>
      ) : !setup ? (
        <Button type="button" variant="outline" disabled={busy} onClick={() => void beginSetup()}>
          Set up authenticator
        </Button>
      ) : (
        <form className="form-stack" onSubmit={finishSetup}>
          <p className="text-sm">
            Scan this QR code with your authenticator app, then enter the generated code.
          </p>
          <img
            src={setup.qrCode}
            alt="QR code for CamFlea authenticator setup"
            className="mfa-qr-code"
          />
          <p className="text-xs text-muted-foreground">
            Can't scan it? Use this setup key: <code>{setup.secret}</code>
          </p>
          <label className="field-wrap">
            <span>Authentication code</span>
            <Input
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              required
            />
          </label>
          <Button type="submit" disabled={busy}>
            {busy ? "Connecting..." : "Connect authenticator"}
          </Button>
        </form>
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

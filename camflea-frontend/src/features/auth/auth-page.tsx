import { Field } from "@/components/layout/form-field";
import { PasswordInput } from "@/features/auth/password-input";
import { SignupAgreements } from "@/features/auth/signup-agreements";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/camflea-api";
import { authInputSchema } from "@/lib/validation/auth";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { MfaScreen } from "./mfa-screen";
import { useMarketplaceScreen } from "./use-marketplace-screen";

export function AuthPage() {
  const screen = useMarketplaceScreen();
  const { data, loading, navigate, navigateAfterAuth, mfaChallengeId, setMfaChallengeId } = screen;
  const userId = data?.userId ?? null;
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [authMode, setAuthMode] = useState<"sign-in" | "sign-up">("sign-in");
  useEffect(() => {
    setRecovery(new URLSearchParams(window.location.search).get("recovery") === "1");
    return authClient.onChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
  }, []);
  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    if (authMode === "sign-up" && password !== form.get("confirmPassword")) {
      toast.error("Passwords must match.");
      return;
    }
    const parsed =
      authMode === "sign-in"
        ? authInputSchema.signin.safeParse({ email, password })
        : authInputSchema.signup.safeParse({
            email,
            password,
            firstName: String(form.get("first_name") ?? "").trim(),
            lastName: String(form.get("last_name") ?? "").trim(),
          });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your account details.");
      return;
    }
    setBusy(true);
    if (authMode === "sign-in") {
      setMfaChallengeId(null);
      const { error } = await authClient.signIn(email, password);
      if (error) toast.error(error.message);
      else {
        try {
          const settings = await authClient.emailMfaSettings();
          if (settings.enabled) {
            const challenge = await authClient.sendEmailMfaCode();
            setMfaChallengeId(challenge.challengeId);
          } else {
            toast.success("Welcome back to CamFlea");
            await navigateAfterAuth();
          }
        } catch {
          await authClient.signOut();
          toast.error("We could not send your email verification code. Please try again.");
        }
      }
    } else {
      const metadata = {
        first_name: String(form.get("first_name") ?? "").trim(),
        last_name: String(form.get("last_name") ?? "").trim(),
      };
      const { data, error } = await authClient.signUp(email, password, metadata);
      if (error) toast.error(error.message);
      else if (!data.session) toast.success("Check your email to confirm your student account.");
      else {
        toast.success("Your student account is ready");
        await navigateAfterAuth();
      }
    }
    setBusy(false);
  }

  if (recovery) {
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
            <p className="eyebrow">ACCOUNT RECOVERY</p>
            <h1>Choose a new password</h1>
            {loading ? (
              <p>Checking your link...</p>
            ) : !userId ? (
              <p>This link is invalid or expired. Request a new reset email.</p>
            ) : (
              <form
                className="form-stack"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const parsed = authInputSchema.passwordUpdate.safeParse(
                    Object.fromEntries(new FormData(event.currentTarget)),
                  );
                  if (!parsed.success)
                    return void toast.error(
                      parsed.error.issues[0]?.message ?? "Check the passwords.",
                    );
                  setBusy(true);
                  try {
                    const { error } = await authClient.updatePassword(parsed.data.password);
                    if (error) return void toast.error(error.message);
                    toast.success("Password updated");
                    await navigate({ to: "/browse", replace: true });
                  } catch {
                    toast.error("Unable to update your password. Try again.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Field label="New password">
                  <PasswordInput
                    name="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </Field>
                <Field label="Confirm password">
                  <PasswordInput
                    name="confirmPassword"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </Field>
                <Button disabled={busy}>Update password</Button>
              </form>
            )}
            <a className="text-command" href="/auth">
              Back to sign in
            </a>
          </div>
        </section>
      </main>
    );
  }
  if (mfaChallengeId) return <MfaScreen screen={screen} />;
  {
    return (
      <main className="auth-page">
        <section className="auth-frame">
          <Link to="/" className="back-link">
            <ArrowLeft size={17} /> Back to CamFlea
          </Link>
          <div className="auth-card">
            <img src="/camflea-assets/logo.png" alt="CamFlea" className="auth-logo dark:hidden" />
            <img
              src="/camflea-assets/logo-white.png"
              alt="CamFlea"
              className="auth-logo hidden dark:block"
            />
            <p className="eyebrow">YOUR CAMPUS MARKETPLACE</p>
            <h1>{authMode === "sign-in" ? "Welcome back." : "Join your campus."}</h1>
            <p className="muted-copy">
              {authMode === "sign-in"
                ? "Find the good stuff, close to home."
                : "Buy and sell with students on campus."}
            </p>
            <form onSubmit={handleAuth} className="form-stack">
              {authMode === "sign-up" && (
                <div className="form-row">
                  <Field label="First name">
                    <Input name="first_name" autoComplete="given-name" required />
                  </Field>
                  <Field label="Last name">
                    <Input name="last_name" autoComplete="family-name" required />
                  </Field>
                </div>
              )}
              <Field label="School email">
                <Input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@school.edu"
                  required
                />
              </Field>
              <Field label="Password">
                <PasswordInput
                  name="password"
                  autoComplete={authMode === "sign-in" ? "current-password" : "new-password"}
                  minLength={8}
                  required
                />
              </Field>
              {authMode === "sign-up" && (
                <>
                  <Field label="Confirm password">
                    <PasswordInput
                      name="confirmPassword"
                      autoComplete="new-password"
                      minLength={8}
                      required
                    />
                  </Field>
                  <SignupAgreements />
                </>
              )}
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Please wait…" : authMode === "sign-in" ? "Log in" : "Create account"}
              </Button>
            </form>
            {authMode === "sign-in" && (
              <button
                type="button"
                className="text-command auth-forgot"
                onClick={async () => {
                  const email = window.prompt("Enter your account email to receive a reset link");
                  if (!email) return;
                  const { error } = await authClient.resetPassword(email);
                  if (error) toast.error(error.message);
                  else toast.success("Password reset link sent");
                }}
              >
                Forgot password?
              </button>
            )}
            <p className="auth-switch">
              {authMode === "sign-in" ? "New to CamFlea?" : "Already have an account?"}{" "}
              <button
                type="button"
                className="text-command"
                onClick={() => setAuthMode(authMode === "sign-in" ? "sign-up" : "sign-in")}
              >
                {authMode === "sign-in" ? "Create an account" : "Log in"}
              </button>
            </p>
          </div>
          <p className="auth-note">
            <ShieldCheck size={15} /> For campus community members
          </p>
        </section>
      </main>
    );
  }
}

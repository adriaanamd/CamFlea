import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { CircleUserRound } from "lucide-react";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="field-wrap">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

export function PageTitle({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="page-heading content-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-intro">{subtitle}</p>
      </div>
    </div>
  );
}

export function SignInPrompt({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="signin-prompt">
      <CircleUserRound size={26} />
      <h2>Sign in to see your activity.</h2>
      <p>Your transactions and conversations are only visible to you and the other student.</p>
      <Button onClick={onSignIn}>Log in</Button>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  copy,
}: {
  icon: React.ReactNode;
  title: string;
  copy: string;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h2>{title}</h2>
      <p>{copy}</p>
    </div>
  );
}

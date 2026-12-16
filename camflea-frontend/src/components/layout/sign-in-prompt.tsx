import { Button } from "@/components/ui/button";
import { CircleUserRound } from "lucide-react";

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

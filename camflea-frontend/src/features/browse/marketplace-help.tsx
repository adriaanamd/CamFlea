import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { camfleaApi } from "@/lib/camflea-api";

export function MarketplaceHelp() {
  const [history, setHistory] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Ask CamFlea</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Ask CamFlea</DialogTitle>
        <DialogDescription>
          Sign in to ask about buying, selling or campus rules. Keep personal details out of
          questions.
        </DialogDescription>
        <div
          role="log"
          className="grid gap-2 max-h-[35dvh] overflow-auto text-sm"
          ref={(node) => {
            if (node) node.scrollTop = node.scrollHeight;
          }}
        >
          {history.map((text, i) => (
            <p key={i} className={i % 2 ? "rounded-xl p-3 bg-muted" : "text-right break-words"}>
              {text}
            </p>
          ))}
          {busy && <p>Looking up your question...</p>}
        </div>
        <form
          className="grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const data = new FormData(form);
            const question = String(data.get("question")).trim();
            if (!question || busy) return;
            setBusy(true);
            setHistory((old) => [...old, question]);
            try {
              const { answer } = await camfleaApi.askHelp(question, data.has("ai"));
              setHistory((old) => [...old, answer]);
              form.reset();
            } catch {
              setHistory((old) => [
                ...old,
                "Help is unavailable. Check that you're signed in and try again.",
              ]);
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            className="rounded-xl p-3 border"
            name="question"
            aria-label="Your question"
            placeholder="How do I buy an item?"
            disabled={busy}
            maxLength={400}
            required
          />
          <label className="text-sm">
            <input type="checkbox" name="ai" disabled={busy} /> Allow Groq AI to match this question
            to a help topic
          </label>
          <Button disabled={busy}>Ask</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { camfleaApi } from "@/lib/camflea-api";
import { useState } from "react";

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
          className="flex max-h-[45dvh] flex-col gap-2 overflow-auto pr-1 text-sm"
          ref={(node) => {
            if (node) node.scrollTop = node.scrollHeight;
          }}
        >
          {history.map((text, i) => (
            <p
              key={i}
              className={
                i % 2
                  ? "max-w-[88%] self-start rounded-2xl rounded-bl-sm bg-muted px-3.5 py-2.5 text-foreground"
                  : "max-w-[88%] self-end break-words rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-primary-foreground"
              }
            >
              {text}
            </p>
          ))}
          {busy && <p className="text-muted-foreground">Looking up your question...</p>}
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
            className="min-h-11 rounded-xl border border-input bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:text-sm"
            name="question"
            aria-label="Your question"
            placeholder="How do I buy an item?"
            disabled={busy}
            maxLength={400}
            required
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-muted-foreground">
            <input type="checkbox" name="ai" className="h-5 w-5 shrink-0 accent-primary" disabled={busy} />{" "}
            Allow Groq AI to match this question to a help topic
          </label>
          <Button disabled={busy}>Ask</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

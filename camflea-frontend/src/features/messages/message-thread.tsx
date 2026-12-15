import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { useOptionalAccountStatus } from "@/components/account-status-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Tables } from "@/integrations/supabase/types";

type Message = Tables<"marketplace_messages">;
export function MessageThread({
  participantName,
  listingTitle,
  messages,
  onSend,
  onBack,
  currentUserId,
  disabled,
}: {
  participantName: string;
  listingTitle?: string | undefined;
  messages: Message[];
  onSend: (body: string) => Promise<void>;
  onBack?: () => void;
  currentUserId?: string | undefined;
  disabled?: boolean;
}) {
  const accountStatus = useOptionalAccountStatus();
  const messageDisabled = disabled ?? (accountStatus ? !accountStatus.canUseMarketplace : false);
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: "end" });
  }, [messages.length]);
  const [body, setBody] = useState("");
  const [failedBody, setFailedBody] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const content = failedBody || body;
    if (messageDisabled || !content.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSend(content);
      setBody("");
      setFailedBody("");
    } catch {
      setFailedBody(content);
      setError("Your message couldn't be sent. Check your connection and retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label={`Conversation with ${participantName}`} className="message-thread-panel">
      <header className="flex items-center gap-3 border-b p-4">
        {onBack && (
          <Button variant="ghost" size="icon" aria-label="Back to conversations" onClick={onBack}>
            <ArrowLeft />
          </Button>
        )}
        <div>
          <h2 className="font-semibold">{participantName}</h2>
          {listingTitle && <p className="text-sm text-muted-foreground">About {listingTitle}</p>}
        </div>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {messages.map((message) => (
          <article
            key={message.id}
            className={`max-w-[85%] rounded-xl p-3 ${message.sender_id === currentUserId ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            <p className="whitespace-pre-wrap break-words">{message.body}</p>
            {message.attachments?.map((url, index) =>
              !url ? (
                <span key={index}>Attachment unavailable</span>
              ) : /\.mp4(?:\?|$)/i.test(url) ? (
                <video
                  key={index}
                  src={url}
                  controls
                  preload="metadata"
                  className="max-h-72 max-w-full"
                />
              ) : (
                <a key={index} href={url} target="_blank" rel="noreferrer">
                  <img
                    src={url}
                    alt="Message attachment"
                    loading="lazy"
                    className="max-h-72 max-w-full rounded"
                  />
                </a>
              ),
            )}
            <time
              className={`text-xs ${message.sender_id === currentUserId ? "text-primary-foreground/80" : "text-muted-foreground"}`}
            >
              {new Date(message.created_at).toLocaleString()}
            </time>
          </article>
        ))}
        <div ref={endRef} />
      </div>
      <form className="message-compose" onSubmit={submit}>
        <Input
          aria-label="Message"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={4000}
          placeholder="Write a message"
          disabled={messageDisabled || busy}
        />
        <Button type="submit" aria-label="Send" disabled={messageDisabled || busy}>
          <Send />
        </Button>
      </form>
      {messageDisabled ? (
        <p role="status" className="px-3 pb-3 text-sm text-muted-foreground">
          Your account is restricted and cannot send messages.
        </p>
      ) : null}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between px-3 pb-3 text-sm text-destructive"
        >
          <span>{error}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy || messageDisabled}
            onClick={() => void submit()}
          >
            Retry
          </Button>
        </div>
      )}
    </section>
  );
}

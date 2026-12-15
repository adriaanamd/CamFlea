import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Image, Send, Smile, UserRound, X } from "lucide-react";
import { useOptionalAccountStatus } from "@/components/account-status-context";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/integrations/supabase/types";

type Message = Tables<"marketplace_messages">;
const MESSAGE_EMOJIS = [
  "🙂",
  "👋",
  "😊",
  "👍",
  "🙏",
  "✨",
  "📚",
  "📍",
  "🕒",
  "✅",
  "💬",
  "❤️",
];

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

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
  onSend: (body: string, photos?: File[] | File) => Promise<void>;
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
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const previews = photos.map((photo) => URL.createObjectURL(photo));
    setPhotoPreviews(previews);
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);
  async function submit(event?: FormEvent) {
    event?.preventDefault();
    const content = body.trim() || (photos.length ? "Photo" : "");
    if (messageDisabled || !content.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onSend(content, photos.length === 1 ? photos[0] : photos.length ? photos : undefined);
      setBody("");
      setPhotos([]);
      setEmojiOpen(false);
    } catch {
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
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary"
            aria-hidden="true"
          >
            {initials(participantName) || <UserRound size={18} />}
          </div>
          <div className="min-w-0">
            <h2 className="font-semibold">{participantName}</h2>
            {listingTitle && (
              <p className="truncate text-sm text-muted-foreground" title={listingTitle}>
                About {listingTitle}
              </p>
            )}
          </div>
        </div>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {!messages.length && (
          <div className="message-empty-state" role="status">
            <div className="grid h-11 w-11 place-items-center rounded-full bg-primary/10 text-primary">
              <Send size={18} aria-hidden="true" />
            </div>
            <strong>Start the conversation</strong>
            <span>Ask about the item or suggest a convenient meet-up time.</span>
          </div>
        )}
        {messages.map((message) => (
          <article
            key={message.id}
            className={`max-w-[85%] rounded-xl p-3 ${message.sender_id === currentUserId ? "ml-auto bg-primary text-primary-foreground" : "bg-muted"}`}
          >
            <p className="whitespace-pre-wrap break-words">{message.body}</p>
            {message.attachments?.map((url, index) =>
              !url ? (
                <span key={index}>Attachment unavailable</span>
              ) : /\.(?:mp4|mov|avi|wmv|webm|m4v)(?:\?|$)/i.test(url) ? (
                <video
                  key={index}
                  src={url}
                  controls
                  preload="metadata"
                  className="max-h-72 max-w-full"
                />
              ) : (
                <button
                  key={index}
                  type="button"
                  className="block rounded focus-visible:outline focus-visible:outline-2"
                  onClick={() => setLightboxUrl(url)}
                  aria-label="Open message photo"
                >
                  <img
                    src={url}
                    alt="Message attachment"
                    loading="lazy"
                    className="max-h-72 max-w-full rounded"
                  />
                </button>
              ),
            )}
            <time
              dateTime={message.created_at}
              className={`text-xs ${message.sender_id === currentUserId ? "text-primary-foreground/80" : "text-muted-foreground"}`}
            >
              {new Date(message.created_at).toLocaleString()}
            </time>
          </article>
        ))}
        <div ref={endRef} />
      </div>
      <div className="message-attachment-bar flex flex-wrap items-center gap-2 px-3 pt-2 text-sm">
        <label className="flex cursor-pointer items-center gap-1 underline focus-within:ring-2">
          <Image size={15} aria-hidden="true" />
          Attach photo
          <input
            type="file"
            className="sr-only"
            accept="image/jpeg,image/png,image/webp"
            multiple
            disabled={busy || messageDisabled}
            onChange={(event) => {
              const selected = Array.from(event.target.files ?? []);
              event.target.value = "";
              if (!selected.length) return;
              const next = [...photos, ...selected];
              if (
                next.length > 5 ||
                next.some(
                  (file) =>
                    file.size > 5 * 1024 * 1024 ||
                    !["image/jpeg", "image/png", "image/webp"].includes(file.type),
                )
              ) {
                setError("Choose up to five JPEG, PNG or WebP photos, 5 MB each.");
                return;
              }
              setError("");
              setPhotos(next);
            }}
          />
        </label>
        {photos.length > 0 && (
          <div
            className="message-attachment-previews"
            role="group"
            aria-label={`${photos.length} attached photos`}
          >
            {photos.map((photo, index) => (
              <div
                key={`${photo.name}-${photo.lastModified}-${index}`}
                className="message-attachment-preview"
              >
                {photoPreviews[index] ? (
                  <img src={photoPreviews[index]} alt="" aria-hidden="true" />
                ) : null}
                <span className="sr-only">{photo.name}</span>
                <button
                  type="button"
                  disabled={busy}
                  className="message-attachment-remove"
                  onClick={() => setPhotos((current) => current.filter((_, item) => item !== index))}
                  aria-label={`Remove ${photo.name}`}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            ))}
            <span className="text-xs text-muted-foreground">{photos.length}/5 photos</span>
          </div>
        )}
      </div>
      <form className="message-compose" onSubmit={submit}>
        <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Add emoji"
              disabled={messageDisabled || busy}
            >
              <Smile aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Add a reaction
            </p>
            <div className="grid grid-cols-6 gap-1" role="group" aria-label="Emoji choices">
              {MESSAGE_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="grid h-9 w-9 place-items-center rounded-lg text-lg hover:bg-accent focus-visible:outline focus-visible:outline-2"
                  onClick={() => {
                    setBody((current) => `${current}${emoji}`);
                    setEmojiOpen(false);
                    window.requestAnimationFrame(() => composerRef.current?.focus());
                  }}
                  aria-label={`Insert ${emoji}`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>
        <Textarea
          ref={composerRef}
          aria-label="Message"
          aria-describedby="message-composer-help"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={2000}
          placeholder="Write a message"
          disabled={messageDisabled || busy}
          rows={1}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void submit();
            }
          }}
        />
        <Button
          type="submit"
          aria-label="Send"
          disabled={messageDisabled || busy || (!body.trim() && photos.length === 0)}
        >
          <Send />
        </Button>
      </form>
      <p id="message-composer-help" className="px-3 pb-2 text-xs text-muted-foreground">
        Enter to send · Shift+Enter for a new line · Photos are limited to 5 MB each.
      </p>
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
      {lightboxUrl ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setLightboxUrl(null);
          }}
        >
          <section
            className="relative max-h-full max-w-4xl"
            role="dialog"
            aria-modal="true"
            aria-label="Message photo"
          >
            <button
              type="button"
              className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close message photo"
            >
              <X size={18} aria-hidden="true" />
            </button>
            <img
              src={lightboxUrl}
              alt="Expanded message attachment"
              className="max-h-[85vh] max-w-full rounded-lg object-contain"
            />
          </section>
        </div>
      ) : null}
    </section>
  );
}

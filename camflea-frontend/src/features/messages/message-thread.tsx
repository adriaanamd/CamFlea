import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Camera, Image, Send, Smile, UserRound, X } from "lucide-react";
import { useOptionalAccountStatus } from "@/components/account/account-status-context";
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

function formatMessageTime(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  return sameDay
    ? new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(date)
    : new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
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
  const streamRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.scrollTop = stream.scrollHeight;
    }
  }, [messages.length]);

  const [body, setBody] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const lightboxCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const scrollToBottom = () => {
      const stream = streamRef.current;
      if (stream) stream.scrollTop = stream.scrollHeight;
    };
    viewport.addEventListener("resize", scrollToBottom);
    return () => viewport.removeEventListener("resize", scrollToBottom);
  }, []);

  useEffect(() => {
    if (!lightboxUrl) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    lightboxCloseRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxUrl(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [lightboxUrl]);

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
      <header className="message-thread-header">
        {onBack && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="message-back-btn min-[901px]:hidden"
            aria-label="Back to conversations"
            onClick={onBack}
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </Button>
        )}
        <div className="message-thread-identity">
          <div className="message-thread-avatar" aria-hidden="true">
            {initials(participantName) || <UserRound size={18} />}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate">{participantName}</h2>
            {listingTitle && (
              <p className="message-thread-listing truncate" title={listingTitle}>
                About {listingTitle}
              </p>
            )}
          </div>
        </div>
      </header>

      <div ref={streamRef} className="message-thread-stream" aria-live="polite">
        {!messages.length && (
          <div className="message-empty-state" role="status">
            <div className="message-empty-icon">
              <Send size={18} aria-hidden="true" />
            </div>
            <strong>Start the conversation</strong>
            <span>Ask about the item or suggest a convenient meet-up time.</span>
          </div>
        )}
        {messages.map((message) => {
          const isMine = Boolean(currentUserId && message.sender_id === currentUserId);
          return (
            <article
              key={message.id}
              data-sender={isMine ? "self" : "other"}
              className={isMine ? "message-item message-item-mine" : "message-item message-item-theirs"}
            >
              <p className="message-item-body">{message.body}</p>
              {message.attachments?.map((url, index) =>
                !url ? (
                  <span key={index} className="message-attachment-missing">
                    Attachment unavailable
                  </span>
                ) : /\.(?:mp4|mov|avi|wmv|webm|m4v)(?:\?|$)/i.test(url) ? (
                  <video
                    key={index}
                    src={url}
                    controls
                    preload="metadata"
                    className="message-media-attachment"
                  />
                ) : (
                  <button
                    key={index}
                    type="button"
                    className="message-photo-trigger"
                    onClick={() => setLightboxUrl(url)}
                    aria-label="Open message photo"
                  >
                    <img
                      src={url}
                      alt="Message attachment"
                      loading="lazy"
                      className="message-media-attachment"
                    />
                  </button>
                ),
              )}
              <time dateTime={message.created_at} className="message-item-time">
                {formatMessageTime(message.created_at)}
              </time>
            </article>
          );
        })}
      </div>

      <footer className="message-composer-dock">
        {photos.length > 0 && (
          <div className="message-attachment-strip">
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
                    onClick={() =>
                      setPhotos((current) => current.filter((_, item) => item !== index))
                    }
                    aria-label={`Remove ${photo.name}`}
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
            <span className="message-attachment-count">{photos.length}/5 photos</span>
          </div>
        )}

        <form className="message-compose" onSubmit={submit}>
          <div className="message-compose-actions">
            <label
              className="message-attach-trigger"
              title="Attach photo (JPEG, PNG, WebP)"
              aria-disabled={busy || messageDisabled}
            >
              <Image size={18} aria-hidden="true" />
              <span className="sr-only">Attach photo</span>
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

            <label
              className="message-attach-trigger min-[901px]:hidden"
              title="Take a photo"
              aria-disabled={busy || messageDisabled}
            >
              <Camera size={18} aria-hidden="true" />
              <span className="sr-only">Take photo</span>
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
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

            <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="message-emoji-trigger"
                  aria-label="Add emoji"
                  disabled={messageDisabled || busy}
                >
                  <Smile size={18} aria-hidden="true" />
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
          </div>

          <Textarea
            ref={composerRef}
            aria-label="Message"
            aria-describedby="message-composer-help"
            className="message-compose-input"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={2000}
            placeholder="Write a message..."
            disabled={messageDisabled || busy}
            rows={1}
            onFocus={() => {
              const stream = streamRef.current;
              if (stream) {
                window.setTimeout(() => {
                  stream.scrollTop = stream.scrollHeight;
                }, 150);
              }
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
          />

          <Button
            type="submit"
            size="icon"
            className="message-send-btn"
            aria-label="Send"
            disabled={messageDisabled || busy || (!body.trim() && photos.length === 0)}
          >
            <Send size={16} aria-hidden="true" />
          </Button>
        </form>

        <p id="message-composer-help" className="message-composer-help hidden sm:block">
          Enter to send · Shift+Enter for a new line · Up to 5 photos (5 MB each)
        </p>

        {messageDisabled ? (
          <p role="status" className="message-composer-status">
            Your account is restricted and cannot send messages.
          </p>
        ) : null}

        {error && (
          <div role="alert" className="message-composer-error">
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
      </footer>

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
              ref={lightboxCloseRef}
              type="button"
              className="absolute right-2 top-2 grid h-11 w-11 place-items-center rounded-full bg-black/75 text-white hover:bg-black/90"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close message photo"
            >
              <X size={20} aria-hidden="true" />
            </button>
            <img
              src={lightboxUrl}
              alt="Expanded message attachment"
              className="max-h-[85dvh] max-w-full rounded-lg object-contain"
            />
          </section>
        </div>
      ) : null}
    </section>
  );
}

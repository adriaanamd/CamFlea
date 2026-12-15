import { EyeOff, MessageCircle, RotateCcw } from "lucide-react";
import { ConfirmAction } from "@/components/confirm-action";
import { Button } from "@/components/ui/button";
import type { Tables } from "@/integrations/supabase/types";
type Message = Tables<"marketplace_messages">;
export type Conversation = {
  participantId: string;
  name: string;
  listingTitle?: string | undefined;
  messages: Message[];
  unreadCount?: number;
};

function initials(value: string) {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function shortActivity(value: string | undefined) {
  if (!value) return "";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(
    new Date(value),
  );
}
export function ConversationList({
  conversations,
  selectedId,
  onSelect,
  onHide,
  hiddenConversations = [],
  onRestore,
}: {
  conversations: Conversation[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onHide?: (id: string) => void;
  hiddenConversations?: Conversation[];
  onRestore?: (id: string) => void;
}) {
  return (
    <nav aria-label="Conversations" className="conversation-list-panel">
      <h2 className="px-2 py-2 font-semibold">Conversations</h2>
      {conversations.length ? (
        conversations.map((conversation) => (
          <div key={conversation.participantId} className="mb-1 flex items-stretch gap-1">
            <Button
              variant={selectedId === conversation.participantId ? "secondary" : "ghost"}
              className="h-auto min-w-0 flex-1 justify-start whitespace-normal p-3 text-left"
              onClick={() => onSelect(conversation.participantId)}
            >
              <span className="conversation-list-avatar" aria-hidden="true">
                {initials(conversation.name) || <MessageCircle size={16} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <strong className="truncate">{conversation.name}</strong>
                  <time className="shrink-0 text-[0.65rem] text-muted-foreground">
                    {shortActivity(conversation.messages.at(-1)?.created_at)}
                  </time>
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {conversation.messages.at(-1)?.body ?? conversation.listingTitle ?? "Conversation"}
                </span>
                {conversation.listingTitle ? (
                  <span className="block truncate text-[0.68rem] text-muted-foreground/80">
                    About {conversation.listingTitle}
                  </span>
                ) : null}
              </span>
              {conversation.unreadCount ? (
                <span className="conversation-unread-count" aria-label={`${conversation.unreadCount} unread messages`}>
                  {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
                </span>
              ) : null}
            </Button>
            {onHide ? (
              <ConfirmAction
                title="Hide this conversation?"
                description="It will leave this list on this device. New messages can make it visible again."
                confirmLabel="Hide conversation"
                onConfirm={() => onHide(conversation.participantId)}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Hide conversation with ${conversation.name}`}
                >
                  <EyeOff size={16} aria-hidden="true" />
                </Button>
              </ConfirmAction>
            ) : null}
          </div>
        ))
      ) : (
        <p className="p-2 text-sm text-muted-foreground">No conversations yet.</p>
      )}
      {hiddenConversations.length > 0 && onRestore ? (
        <details className="mt-4 border-t pt-3">
          <summary className="cursor-pointer px-2 text-sm font-medium text-muted-foreground">
            Hidden conversations ({hiddenConversations.length})
          </summary>
          <div className="mt-2 space-y-1">
            {hiddenConversations.map((conversation) => (
              <div
                key={conversation.participantId}
                className="flex items-center gap-2 px-2 text-sm"
              >
                <span className="min-w-0 flex-1 truncate">{conversation.name}</span>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-primary hover:bg-accent"
                  onClick={() => onRestore(conversation.participantId)}
                >
                  <RotateCcw size={13} aria-hidden="true" /> Restore
                </button>
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </nav>
  );
}

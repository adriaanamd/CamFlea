import { EyeOff, MessageCircle, RotateCcw } from "lucide-react";
import { ConfirmAction } from "@/components/feedback/confirm-action";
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

function previewText(conversation: Conversation) {
  const last = conversation.messages.at(-1);
  if (last?.body?.trim()) return last.body;
  if (last?.attachments?.length) return "Sent a photo";
  return conversation.listingTitle ?? "Conversation";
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
      <div className="conversation-list-header">
        <h2>Conversations</h2>
        {conversations.length > 0 && (
          <span className="conversation-count-pill">{conversations.length}</span>
        )}
      </div>

      <div className="conversation-list-scroll">
        {conversations.length ? (
          <div className="conversation-list-items">
            {conversations.map((conversation) => {
              const isSelected = selectedId === conversation.participantId;
              return (
                <div
                  key={conversation.participantId}
                  className="conversation-row"
                  data-selected={isSelected ? "true" : "false"}
                >
                  <button
                    type="button"
                    aria-current={isSelected ? "true" : undefined}
                    className="conversation-row-btn"
                    onClick={() => onSelect(conversation.participantId)}
                  >
                    <span className="conversation-list-avatar" aria-hidden="true">
                      {initials(conversation.name) || <MessageCircle size={16} />}
                    </span>
                    <span className="conversation-row-content">
                      <span className="conversation-row-top">
                        <strong className="conversation-row-name">{conversation.name}</strong>
                        <time className="conversation-row-time">
                          {shortActivity(conversation.messages.at(-1)?.created_at)}
                        </time>
                      </span>
                      <span className="conversation-row-preview">
                        {previewText(conversation)}
                      </span>
                      {conversation.listingTitle ? (
                        <span className="conversation-row-listing" title={conversation.listingTitle}>
                          About {conversation.listingTitle}
                        </span>
                      ) : null}
                    </span>
                    {conversation.unreadCount ? (
                      <span
                        className="conversation-unread-count"
                        aria-label={`${conversation.unreadCount} unread messages`}
                      >
                        {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
                      </span>
                    ) : null}
                  </button>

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
                        className="conversation-hide-btn"
                        aria-label={`Hide conversation with ${conversation.name}`}
                      >
                        <EyeOff size={15} aria-hidden="true" />
                      </Button>
                    </ConfirmAction>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : (
          <p className="conversation-list-empty">No conversations yet.</p>
        )}

        {hiddenConversations.length > 0 && onRestore ? (
          <details className="conversation-hidden-drawer">
            <summary>Hidden conversations ({hiddenConversations.length})</summary>
            <div className="conversation-hidden-list">
              {hiddenConversations.map((conversation) => (
                <div key={conversation.participantId} className="conversation-hidden-item">
                  <span className="truncate">{conversation.name}</span>
                  <button
                    type="button"
                    className="conversation-restore-btn"
                    onClick={() => onRestore(conversation.participantId)}
                  >
                    <RotateCcw size={13} aria-hidden="true" /> Restore
                  </button>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    </nav>
  );
}

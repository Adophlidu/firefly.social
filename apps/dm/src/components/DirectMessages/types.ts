import type { DmAttachmentDraft, PendingDmTip } from '@dimensiondev/orb-chat';

export type InboxTab = 'all' | 'unread' | 'requests' | 'hidden';

/**
 * The tip recipient, in the shape the host's tip modal expects. A narrowed stand-in for apps/web's
 * `FireflyIdentity`: DM only ever tips a Lens peer, and the host re-widens it on receipt.
 */
export interface DmTipIdentity {
    source: string;
    id: string;
}

export interface DirectMessageContact {
    id: string;
    targetUserId: string;
    name: string;
    handle: string;
    initials: string;
    avatarClassName?: string;
    avatarUrl?: string;
    isOnline?: boolean;
}

export interface DirectMessageConversation extends DirectMessageContact {
    preview: string;
    timestamp: string;
    lastMessageAt?: string | null;
    unreadCount: number;
    lastReadMessageId: string | null;
    isMuted?: boolean;
    isPinned?: boolean;
    isHidden?: boolean;
    isRequest?: boolean;
}

export interface DirectMessageMedia {
    type: 'image' | 'video';
    url: string;
    coverUrl?: string;
    width?: number;
    height?: number;
    aspectRatio?: number;
}

interface DirectMessageItemBase {
    id: string;
    createdAt: string;
    timestamp: string;
    isSelf: boolean;
}

export type DirectMessageItem = DirectMessageItemBase &
    (
        | {
              kind: 'text';
              content: string;
              status?: 'pending' | 'sent' | 'failed';
              pendingAttachments?: DmAttachmentDraft[];
          }
        | {
              kind: 'media';
              content: string;
              attachments: DirectMessageMedia[];
              status?: 'pending' | 'sent' | 'failed';
              pendingAttachments?: DmAttachmentDraft[];
          }
        | {
              kind: 'sticker';
              content: string;
              url: string;
              fallbackUrl?: string;
          }
        | {
              kind: 'tip';
              content: string;
              interactiveActionId?: string;
              pendingTip?: PendingDmTip;
              status?: 'pending' | 'sent' | 'failed';
          }
        | {
              kind: 'unknown';
          }
    );

// What the composer hands off on send. Grouping the payload behind one type means a future sendable
// message type extends this (a new field) instead of widening the onSend signature everywhere.
export interface MessageDraft {
    content: string;
    attachments: DmAttachmentDraft[];
}

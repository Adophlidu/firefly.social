import type { EveMessage, EveMessageMetadata, EveMessagePart } from 'eve/client';

import type { ImageAttachmentDraft } from '#/lib/imageAttachments.js';

export interface QueuedChatDraft {
    readonly id: string;
    readonly text: string;
    readonly attachments: readonly ImageAttachmentDraft[];
}

export function createQueuedDraft(
    text: string,
    attachments: readonly ImageAttachmentDraft[],
    id = crypto.randomUUID(),
): QueuedChatDraft {
    return { id, text, attachments };
}

export function enqueueDraft(queue: readonly QueuedChatDraft[], draft: QueuedChatDraft): readonly QueuedChatDraft[] {
    return [...queue, draft];
}

export function takeNextDraft(queue: readonly QueuedChatDraft[]): {
    readonly next: QueuedChatDraft | null;
    readonly remaining: readonly QueuedChatDraft[];
} {
    if (queue.length === 0) return { next: null, remaining: queue };
    return { next: queue[0], remaining: queue.slice(1) };
}

export function hasDraftContent(text: string, attachments: readonly unknown[]): boolean {
    return Boolean(text.trim() || attachments.length);
}

export type QueuedUserMessage = EveMessage & {
    readonly metadata: EveMessageMetadata & { readonly queued: true };
};

/** Local user row parked behind an in-flight turn. Pulses until eve accepts it. */
export function draftToPendingUserMessage(draft: QueuedChatDraft): QueuedUserMessage {
    const parts: EveMessagePart[] = [];
    if (draft.text) parts.push({ type: 'text', text: draft.text });

    for (const file of draft.attachments) {
        parts.push({
            type: 'file',
            mediaType: file.mediaType,
            url: file.previewUrl,
            filename: file.filename,
            size: file.size,
        });
    }

    return {
        id: `pending:${draft.id}`,
        role: 'user',
        metadata: { optimistic: true, queued: true, status: 'submitted' },
        parts,
    };
}

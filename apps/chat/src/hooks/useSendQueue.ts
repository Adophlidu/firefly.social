'use client';

import { useCallback, useRef, useState } from 'react';

import type { ImageAttachmentDraft } from '#/lib/imageAttachments.js';
import { createQueuedDraft, enqueueDraft, type QueuedChatDraft } from '#/lib/sendQueue.js';

export function useSendQueue() {
    const [pending, setPending] = useState<readonly QueuedChatDraft[]>([]);
    const pendingRef = useRef(pending);
    pendingRef.current = pending;

    const enqueue = useCallback((text: string, attachments: readonly ImageAttachmentDraft[]) => {
        const draft = createQueuedDraft(text, attachments);
        setPending((current) => enqueueDraft(current, draft));
        return draft;
    }, []);

    const dropFirst = useCallback(() => {
        setPending((current) => current.slice(1));
    }, []);

    const clear = useCallback(() => {
        pendingRef.current = [];
        setPending([]);
    }, []);

    return {
        pending,
        pendingRef,
        enqueue,
        dropFirst,
        clear,
    };
}

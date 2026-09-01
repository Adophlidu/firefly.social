import { describe, expect, it } from 'vitest';

import type { ImageAttachmentDraft } from '#/lib/imageAttachments.js';
import {
    createQueuedDraft,
    draftToPendingUserMessage,
    enqueueDraft,
    hasDraftContent,
    takeNextDraft,
} from '#/lib/sendQueue.js';

function attachment(id: string): ImageAttachmentDraft {
    return {
        id,
        filename: `${id}.png`,
        mediaType: 'image/png',
        previewUrl: `blob:${id}`,
        bytes: new Uint8Array([1]),
        size: 1,
    };
}

describe('sendQueue', () => {
    it('appends drafts and takes the oldest first', () => {
        const first = createQueuedDraft('one', [], 'a');
        const second = createQueuedDraft('two', [attachment('img')], 'b');
        const queue = enqueueDraft(enqueueDraft([], first), second);

        expect(takeNextDraft(queue)).toEqual({ next: first, remaining: [second] });
    });

    it('treats whitespace-only text without attachments as empty', () => {
        expect(hasDraftContent('  \n', [])).toBe(false);
        expect(hasDraftContent('', [attachment('img')])).toBe(true);
        expect(hasDraftContent('hi', [])).toBe(true);
    });

    it('projects a queued user row with optimistic submitted metadata', () => {
        const draft = createQueuedDraft('hello', [attachment('shot')], 'q1');
        const message = draftToPendingUserMessage(draft);

        expect(message.id).toBe('pending:q1');
        expect(message.role).toBe('user');
        expect(message.metadata).toEqual({ optimistic: true, queued: true, status: 'submitted' });
        expect(message.parts).toEqual([
            { type: 'text', text: 'hello' },
            { type: 'file', mediaType: 'image/png', url: 'blob:shot', filename: 'shot.png', size: 1 },
        ]);
    });
});

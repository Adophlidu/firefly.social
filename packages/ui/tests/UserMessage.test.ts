import { describe, expect, it } from 'vitest';

import { isUserMessagePending } from '#/userMessagePending.js';
import { getUserFileParts, getUserImageParts } from '#/userMessageText.js';

describe('isUserMessagePending', () => {
    it('is true only while a follow-up is queued behind an in-flight turn', () => {
        expect(isUserMessagePending({ metadata: { queued: true, status: 'submitted' } })).toBe(true);
        expect(isUserMessagePending({ metadata: { queued: true } })).toBe(true);
    });

    it('is false when the agent already accepted the turn', () => {
        expect(isUserMessagePending({ metadata: { optimistic: true, status: 'submitted' } })).toBe(false);
        expect(isUserMessagePending({ metadata: { optimistic: true } })).toBe(false);
        expect(isUserMessagePending({ metadata: { status: 'submitted' } })).toBe(false);
        expect(isUserMessagePending({})).toBe(false);
    });

    it('is false after the queued submit fails', () => {
        expect(isUserMessagePending({ metadata: { queued: true, status: 'failed' } })).toBe(false);
    });
});

describe('getUserFileParts', () => {
    it('returns non-image attachments and images without a URL', () => {
        const message = {
            parts: [
                { type: 'text', text: 'hi' },
                { type: 'file', mediaType: 'image/png', url: 'blob:a', filename: 'a.png' },
                { type: 'file', mediaType: 'application/pdf', filename: 'b.pdf' },
                { type: 'file', mediaType: 'text/csv', url: 'blob:c', filename: 'c.csv' },
                { type: 'file', mediaType: 'image/jpeg', filename: 'd.jpg' },
            ],
        };
        expect(getUserFileParts(message).map((part) => part.filename)).toEqual(['b.pdf', 'c.csv', 'd.jpg']);
        expect(getUserImageParts(message).map((part) => part.filename)).toEqual(['a.png']);
    });
});

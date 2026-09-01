import { describe, expect, it } from 'vitest';

import { isUserMessagePending } from '#/userMessagePending.js';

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

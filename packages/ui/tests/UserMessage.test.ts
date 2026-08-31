import { describe, expect, it } from 'vitest';

import { isUserMessagePending } from '#/userMessagePending.js';

describe('isUserMessagePending', () => {
    it('is true while eve still marks the user row optimistic', () => {
        expect(isUserMessagePending({ metadata: { optimistic: true, status: 'submitted' } })).toBe(true);
        expect(isUserMessagePending({ metadata: { optimistic: true } })).toBe(true);
    });

    it('is false after the server confirms or the submit fails', () => {
        expect(isUserMessagePending({ metadata: { optimistic: true, status: 'failed' } })).toBe(false);
        expect(isUserMessagePending({ metadata: { status: 'submitted' } })).toBe(false);
        expect(isUserMessagePending({})).toBe(false);
    });
});

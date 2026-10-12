import { describe, expect, it } from 'vitest';

import { isAlreadyBlankChat } from '#/lib/newChat.js';

describe('isAlreadyBlankChat', () => {
    it('is blank only when there is no session and no local thread', () => {
        expect(isAlreadyBlankChat(null, null, false)).toBe(true);
    });

    it('is not blank when a failed stream left a thread before a session id arrived', () => {
        expect(isAlreadyBlankChat(null, null, true)).toBe(false);
    });

    it('is not blank once either session id is known', () => {
        expect(isAlreadyBlankChat(null, 'live', false)).toBe(false);
        expect(isAlreadyBlankChat('route', null, false)).toBe(false);
    });
});

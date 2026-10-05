import { describe, expect, it } from 'vitest';

import { isTelegramSession } from '#/lib/sessionChannel.js';

describe('isTelegramSession', () => {
    it('matches threads that came in through Telegram', () => {
        expect(isTelegramSession({ channel: 'telegram' })).toBe(true);
    });

    it('treats web, legacy and unknown channels as this app', () => {
        expect(isTelegramSession({ channel: null })).toBe(false);
        expect(isTelegramSession({ channel: 'http' })).toBe(false);
        expect(isTelegramSession({ channel: 'discord' })).toBe(false);
    });

    it('is false for a blank chat with no session yet', () => {
        expect(isTelegramSession(null)).toBe(false);
        expect(isTelegramSession(undefined)).toBe(false);
    });
});

import { describe, expect, it } from 'vitest';

import {
    canInviteToChat,
    FIREFLY_UID_PATTERN,
    getChatInvitePath,
    resolveFireflyAccountUid,
} from '#/helpers/chatInvites.js';
import type { FireflyConnection } from '#/providers/types/Firefly.js';

describe('canInviteToChat', () => {
    it('accepts uids on the hard-coded whitelist', () => {
        expect(canInviteToChat('2296550846')).toBe(true);
    });

    it('rejects unknown or missing uids', () => {
        expect(canInviteToChat('1')).toBe(false);
        expect(canInviteToChat(undefined)).toBe(false);
        expect(canInviteToChat('')).toBe(false);
    });
});

describe('FIREFLY_UID_PATTERN', () => {
    it('matches numeric uids only', () => {
        expect(FIREFLY_UID_PATTERN.test('2296550846')).toBe(true);
        expect(FIREFLY_UID_PATTERN.test('abc')).toBe(false);
        expect(FIREFLY_UID_PATTERN.test('12a')).toBe(false);
        expect(FIREFLY_UID_PATTERN.test('1'.repeat(21))).toBe(false);
    });
});

describe('getChatInvitePath', () => {
    it('builds the /chat invite path', () => {
        expect(getChatInvitePath('2296550846')).toBe('/chat?invite=2296550846');
    });
});

describe('resolveFireflyAccountUid', () => {
    const account = (patch: Partial<FireflyConnection>): FireflyConnection => ({
        account_id: { high: 0, low: 0 },
        id: '1',
        name: 'name',
        platform: 'firefly',
        ...patch,
    });

    it('returns the uid of the connected account', () => {
        expect(
            resolveFireflyAccountUid([account({ connected: false, uid: '1' }), account({ connected: true, uid: '2' })]),
        ).toBe('2');
    });

    it('returns undefined without a connected uid', () => {
        expect(resolveFireflyAccountUid(undefined)).toBeUndefined();
        expect(resolveFireflyAccountUid([account({ connected: true })])).toBeUndefined();
    });
});

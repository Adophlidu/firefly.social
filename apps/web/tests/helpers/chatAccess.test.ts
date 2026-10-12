import { describe, expect, it } from 'vitest';

import {
    isHardcodedChatWhitelisted,
    normalizeChatInviteCode,
    resolveChatWaitlistSocials,
    resolveFireflyAccountUid,
} from '#/helpers/chatAccess.js';
import { isValidChatInviteCode } from '#/helpers/chatInviteCode.js';
import type { FireflyConnection, GetAllConnectionsResponse } from '#/providers/types/Firefly.js';

describe('isHardcodedChatWhitelisted', () => {
    it('accepts uids on the hard-coded whitelist', () => {
        expect(isHardcodedChatWhitelisted('2296550846')).toBe(true);
    });

    it('rejects unknown or missing uids', () => {
        expect(isHardcodedChatWhitelisted('1')).toBe(false);
        expect(isHardcodedChatWhitelisted(undefined)).toBe(false);
        expect(isHardcodedChatWhitelisted('')).toBe(false);
    });
});

describe('normalizeChatInviteCode', () => {
    it('trims surrounding whitespace and keeps the case', () => {
        expect(normalizeChatInviteCode('  Firefly-AI \n')).toBe('Firefly-AI');
        expect(normalizeChatInviteCode('   ')).toBe('');
    });
});

describe('isValidChatInviteCode', () => {
    it('matches the fixed code case-sensitively', () => {
        expect(isValidChatInviteCode('FIREFLY-AI-ALPHA')).toBe(true);
        expect(isValidChatInviteCode('firefly-ai-alpha')).toBe(false);
        expect(isValidChatInviteCode('')).toBe(false);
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

describe('resolveChatWaitlistSocials', () => {
    it('keeps only the connected social accounts', () => {
        const connections = {
            farcaster: { connected: [{ fid: 1, username: 'alice' }], unconnected: [{ fid: 2, username: 'bob' }] },
            twitter: { connected: [{ id: 't1', handle: 'alice_x' }], unconnected: [] },
            lens: { connected: [{ address: '0x1', lens: [{ id: 'l1', fullHandle: 'lens/alice' }] }], unconnected: [] },
            bsky: { connected: [{ id: 'b1', name: 'alice.bsky.social' }], unconnected: [] },
        } as unknown as GetAllConnectionsResponse['data'];

        expect(resolveChatWaitlistSocials(connections)).toEqual({
            farcaster: [{ fid: 1, username: 'alice' }],
            twitter: [{ id: 't1', handle: 'alice_x' }],
            lens: [{ id: 'l1', handle: 'lens/alice' }],
            bsky: [{ id: 'b1', name: 'alice.bsky.social' }],
        });
    });

    it('returns empty lists without connections', () => {
        expect(resolveChatWaitlistSocials(undefined)).toEqual({ farcaster: [], twitter: [], lens: [], bsky: [] });
    });
});

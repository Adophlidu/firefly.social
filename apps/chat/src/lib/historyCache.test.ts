import { describe, expect, it, vi } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import {
    accountIdFromToken,
    getHistoryCacheKey,
    historyStreamIndex,
    isAtLeastAsNew,
    isHistoryPrefix,
    shouldPreferMidTurnCache,
} from '#/lib/historyCache.js';

vi.mock('#/lib/auth.js', () => ({ getAccessToken: vi.fn() }));

function jwt(payload: unknown): string {
    const encode = (value: unknown) =>
        btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/[=]+$/, '');
    return `${encode({ alg: 'HS256' })}.${encode(payload)}.signature`;
}

describe('accountIdFromToken', () => {
    it('reads the account_id claim', () => {
        expect(accountIdFromToken(jwt({ account_id: 'acc-1', issued_at_ms: 1 }))).toBe('acc-1');
    });

    it('decodes base64url payloads', () => {
        const accountId = '?>?>?>~~~';
        const token = jwt({ account_id: accountId });
        expect(token.split('.')[1]).toMatch(/[-_]/);
        expect(accountIdFromToken(token)).toBe(accountId);
    });

    it('returns null without a usable claim', () => {
        expect(accountIdFromToken(jwt({ uid: '42' }))).toBeNull();
        expect(accountIdFromToken(jwt({ account_id: '' }))).toBeNull();
        expect(accountIdFromToken(jwt({ account_id: 42 }))).toBeNull();
    });

    it('returns null for a malformed token', () => {
        expect(accountIdFromToken('opaque-token')).toBeNull();
        expect(accountIdFromToken('a.%%%.c')).toBeNull();
    });
});

describe('getHistoryCacheKey', () => {
    it('scopes the thread to the account', () => {
        expect(getHistoryCacheKey('acc-1', 'wrun_1')).not.toBe(getHistoryCacheKey('acc-2', 'wrun_1'));
    });
});

describe('isHistoryPrefix', () => {
    const history = (...ids: string[]) =>
        ({ session: {}, events: ids.map((id) => ({ type: 'test', data: { id } })) }) as unknown as ChatSessionHistory;

    it('accepts an identical or appended history', () => {
        expect(isHistoryPrefix(history('a', 'b'), history('a', 'b'))).toBe(true);
        expect(isHistoryPrefix(history('a', 'b'), history('a', 'b', 'c'))).toBe(true);
        expect(isHistoryPrefix(history(), history('a'))).toBe(true);
    });

    it('rejects a shorter or rewritten history', () => {
        expect(isHistoryPrefix(history('a', 'b'), history('a'))).toBe(false);
        expect(isHistoryPrefix(history('a', 'b'), history('a', 'c', 'd'))).toBe(false);
        expect(isHistoryPrefix(history('a', 'b'), history('x', 'b'))).toBe(false);
    });
});

describe('isAtLeastAsNew', () => {
    const at = (streamIndex: number | undefined, length = 0) =>
        ({ session: {}, events: Array.from({ length }, () => ({})), streamIndex }) as unknown as ChatSessionHistory;

    it('compares stream cursors, falling back to the event count', () => {
        expect(historyStreamIndex(at(40, 3))).toBe(40);
        expect(historyStreamIndex(at(undefined, 3))).toBe(3);
        expect(isAtLeastAsNew(at(40), at(40))).toBe(true);
        expect(isAtLeastAsNew(at(41), at(40))).toBe(true);
        expect(isAtLeastAsNew(at(39), at(40))).toBe(false);
        expect(isAtLeastAsNew(at(undefined, 50), at(40, 3))).toBe(true);
    });
});

describe('shouldPreferMidTurnCache', () => {
    const history = (streamIndex: number, ...ids: string[]) =>
        ({
            session: {},
            streamIndex,
            events: ids.map((id) => ({ type: 'test', data: { id } })),
        }) as unknown as ChatSessionHistory;

    it('keeps a mid-turn cache that is ahead of a shorter /history', () => {
        expect(shouldPreferMidTurnCache(history(5, 'a', 'b', 'c'), history(2, 'a', 'b'), true)).toBe(true);
    });

    it('does not keep a prefix match or a settled cache', () => {
        expect(shouldPreferMidTurnCache(history(2, 'a', 'b'), history(3, 'a', 'b', 'c'), true)).toBe(false);
        expect(shouldPreferMidTurnCache(history(5, 'a', 'b', 'c'), history(2, 'a', 'b'), false)).toBe(false);
    });
});

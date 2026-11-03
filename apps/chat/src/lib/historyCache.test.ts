import { describe, expect, it, vi } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import {
    accountIdFromToken,
    freshHistoryReplacesCache,
    getHistoryCacheKey,
    historyStreamIndex,
    isAtLeastAsNew,
    isHistoryPrefix,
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

describe('freshHistoryReplacesCache', () => {
    const history = (...types: string[]) =>
        ({
            session: {},
            events: types.map((type, index) => ({ type, data: { turnId: `t${index}` }, meta: {} })),
        }) as unknown as ChatSessionHistory;
    const settled = ['turn.started', 'message.appended', 'turn.completed'];

    it('keeps a cached mount the fresh history confirms as is', () => {
        expect(freshHistoryReplacesCache(history(...settled), history(...settled))).toBe(false);
    });

    it('replaces a settled cache the fresh history reaches past', () => {
        expect(freshHistoryReplacesCache(history(...settled), history(...settled, ...settled))).toBe(true);
        expect(
            freshHistoryReplacesCache(history(...settled), history(...settled, 'turn.started', 'message.appended')),
        ).toBe(true);
    });

    it('keeps a cache that resumes, since the resume streams the newer events', () => {
        const waiting = ['turn.started', 'message.appended'];
        expect(freshHistoryReplacesCache(history(...waiting), history(...waiting, 'turn.completed'))).toBe(false);
    });

    it('replaces a rewritten history', () => {
        expect(freshHistoryReplacesCache(history(...settled, ...settled), history(...settled))).toBe(true);
    });
});

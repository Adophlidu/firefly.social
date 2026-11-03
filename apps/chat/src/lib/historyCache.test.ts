import { describe, expect, it, vi } from 'vitest';

import { accountIdFromToken, getHistoryCacheKey } from '#/lib/historyCache.js';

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

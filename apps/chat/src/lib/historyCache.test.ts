import { describe, expect, it, vi } from 'vitest';

import type { ChatSessionHistory } from '#/lib/api.js';
import {
    accountIdFromToken,
    cachedHistoryCursor,
    freshHistoryReplacesCache,
    getHistoryCacheKey,
    historyStreamIndex,
    isAtLeastAsNew,
    isHistoryPrefix,
    mergeHistoryPage,
} from '#/lib/historyCache.js';
import {
    content,
    contentDelta,
    modelRun,
    modelSettled,
    sessionStarted,
    sessionStream,
    turnSettled,
    userMessage,
} from '#/lib/testing/sessionStream.js';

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
    const at = (streamIndex: number | undefined) =>
        ({ session: {}, events: [], streamIndex }) as unknown as ChatSessionHistory;

    it('compares stream cursors, falling back to the line the events cover', () => {
        const { events } = sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...turnSettled('t1', 'd1'));
        const covered = { session: {}, events } as unknown as ChatSessionHistory;
        expect(historyStreamIndex({ ...covered, streamIndex: 40 })).toBe(40);
        expect(historyStreamIndex(covered)).toBe(2);
        expect(isAtLeastAsNew(at(40), at(40))).toBe(true);
        expect(isAtLeastAsNew(at(41), at(40))).toBe(true);
        expect(isAtLeastAsNew(at(39), at(40))).toBe(false);
        expect(isAtLeastAsNew(covered, at(2))).toBe(true);
    });
});

describe('freshHistoryReplacesCache', () => {
    const asHistory = (builder: ReturnType<typeof sessionStream>) =>
        ({ session: {}, events: [...builder.events] }) as unknown as ChatSessionHistory;
    const firstTurn = () =>
        sessionStream()
            .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
            .commit(...modelRun('t1', 'r1'))
            .commit(content('t1', 'r1', 'p1', 'Hello'), modelSettled('t1', 'r1'), ...turnSettled('t1', 'd1'));

    it('keeps a cached mount the fresh history confirms as is', () => {
        expect(freshHistoryReplacesCache(asHistory(firstTurn()), asHistory(firstTurn()))).toBe(false);
    });

    it('replaces a settled cache the fresh history reaches past', () => {
        const cached = asHistory(firstTurn());
        const fresh = firstTurn().commit(...userMessage('t2', 'd2', 'more', { follows: 't1' }));
        expect(freshHistoryReplacesCache(cached, asHistory(fresh))).toBe(true);
    });

    it('keeps a cache that resumes, since the resume streams the newer events', () => {
        const running = () =>
            sessionStream()
                .commit(sessionStarted(), ...userMessage('t1', 'd1', 'hi'))
                .commit(...modelRun('t1', 'r1'))
                .progress(contentDelta('t1', 'r1', 'p1', 'Hel', 'text'));
        const fresh = running().commit(
            content('t1', 'r1', 'p1', 'Hello'),
            modelSettled('t1', 'r1'),
            ...turnSettled('t1', 'd1'),
        );
        expect(freshHistoryReplacesCache(asHistory(running()), asHistory(fresh))).toBe(false);
    });

    it('replaces a rewritten history', () => {
        const longer = firstTurn().commit(...userMessage('t2', 'd2', 'more', { follows: 't1' }));
        expect(freshHistoryReplacesCache(asHistory(longer), asHistory(firstTurn()))).toBe(true);
    });

    it('keeps a settled cache when the fresh page has no new events', () => {
        const cached = asHistory(firstTurn());
        expect(freshHistoryReplacesCache(cached, { ...cached, streamIndex: 99 })).toBe(false);
    });
});

describe('cachedHistoryCursor', () => {
    const history = (streamIndex?: number) =>
        ({ session: {}, events: [], streamIndex }) as unknown as ChatSessionHistory;

    it('is the stored stream line', () => {
        expect(cachedHistoryCursor(history(42))).toBe(42);
    });

    it('is absent when the cache has no line to continue from', () => {
        expect(cachedHistoryCursor(history())).toBeUndefined();
        expect(cachedHistoryCursor(history(0))).toBeUndefined();
        expect(cachedHistoryCursor(history(1.5))).toBeUndefined();
    });
});

describe('mergeHistoryPage', () => {
    const history = (events: string[], extra?: Record<string, unknown>) =>
        ({
            session: { title: events.join('') },
            events: events.map((id) => ({ id })),
            streamIndex: 4,
            ...extra,
        }) as unknown as ChatSessionHistory;

    it('appends when the page echoes the cursor', () => {
        const cached = history(['a', 'b'], { streamIndex: 4, session: { title: 'old' } });
        const page = history(['c'], { from: 4, streamIndex: 6, session: { title: 'new' }, feedback: { t1: 'like' } });

        expect(mergeHistoryPage(cached, page, 4)).toMatchObject({
            session: { title: 'new' },
            events: [{ id: 'a' }, { id: 'b' }, { id: 'c' }],
            streamIndex: 6,
            feedback: { t1: 'like' },
        });
    });

    it('keeps the cached events when the page is caught up', () => {
        const cached = history(['a'], { streamIndex: 4 });
        const page = history([], { from: 4, streamIndex: 4, session: { title: 'renamed' } });

        const merged = mergeHistoryPage(cached, page, 4);
        expect(merged.events).toBe(cached.events);
        expect(merged.session).toMatchObject({ title: 'renamed' });
    });

    it('replaces the cache when the page is the whole thread', () => {
        const cached = history(['a', 'b']);
        const page = history(['a'], { from: 0, streamIndex: 2 });

        expect(mergeHistoryPage(cached, page, 4)).toBe(page);
    });

    it('replaces the cache when an older agent omits from', () => {
        const cached = history(['a']);
        const page = history(['a', 'b', 'c']);

        expect(mergeHistoryPage(cached, page, 4)).toEqual(page);
    });
});

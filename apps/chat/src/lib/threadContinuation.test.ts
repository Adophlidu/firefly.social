import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ChatSessionHistory, ChatSessionRow } from '#/lib/api.js';
import * as api from '#/lib/api.js';
import * as cache from '#/lib/historyCache.js';
import {
    isContinuationRefused,
    loadEarlierThreads,
    moveThreadFlags,
    openContinuation,
} from '#/lib/threadContinuation.js';

vi.mock('#/lib/api.js', async (importOriginal) => ({
    ...(await importOriginal<typeof import('#/lib/api.js')>()),
    continueSession: vi.fn(),
    getSession: vi.fn(),
    getSessionHistory: vi.fn(),
    updateSession: vi.fn(async () => ({})),
}));
vi.mock('#/lib/historyCache.js', () => ({
    readCachedHistory: vi.fn(async () => null),
    writeCachedHistory: vi.fn(async () => undefined),
}));

const row = (sessionId: string, extra: Partial<ChatSessionRow> = {}) =>
    ({ sessionId, title: 'Title', continuedFrom: null, continuedBy: null, ...extra }) as ChatSessionRow;
const history = (sessionId: string, extra: Partial<ChatSessionRow> = {}): ChatSessionHistory => ({
    session: row(sessionId, extra),
    events: [],
});

function serve(...histories: ChatSessionHistory[]) {
    const byId = new Map(histories.map((item) => [item.session.sessionId, item]));
    vi.mocked(api.getSessionHistory).mockImplementation(async (id) => {
        const found = byId.get(id);
        if (!found) throw new Error('offline');
        return found;
    });
}

beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cache.readCachedHistory).mockResolvedValue(null);
});

describe('openContinuation', () => {
    it('starts a created thread empty, under the old title', async () => {
        vi.mocked(api.continueSession).mockResolvedValue({ sessionId: 'b', created: true });
        const { history: next, skipped } = await openContinuation('a', row('a', { isArchived: true }));
        expect(next.events).toEqual([]);
        expect(next.session).toMatchObject({
            sessionId: 'b',
            title: 'Title',
            continuedFrom: 'a',
            continuedBy: null,
            isArchived: false,
        });
        expect(skipped).toEqual([]);
        expect(api.getSessionHistory).not.toHaveBeenCalled();
    });

    it('opens a thread continued elsewhere where it now stands', async () => {
        vi.mocked(api.continueSession).mockResolvedValue({ sessionId: 'b', created: false });
        serve(history('b', { continuedFrom: 'a', continuedBy: 'c' }), history('c', { continuedFrom: 'b' }));
        const { history: next, skipped } = await openContinuation('a', null);
        expect(next.session.sessionId).toBe('c');
        expect(skipped.map((item) => item.session.sessionId)).toEqual(['b']);
    });
});

describe('isContinuationRefused', () => {
    it('tells a refusal from a failure worth a retry', () => {
        for (const status of [400, 403, 404]) expect(isContinuationRefused(new api.ApiError('no', status))).toBe(true);

        expect(isContinuationRefused(new api.ApiError('down', 503))).toBe(false);
        expect(isContinuationRefused(new TypeError('Failed to fetch'))).toBe(false);
    });
});

describe('moveThreadFlags', () => {
    it('moves the pin and the bookmark to the new thread', async () => {
        vi.mocked(api.getSession).mockResolvedValue({ session: row('a', { isPinned: true, isBookmarked: true }) });
        await moveThreadFlags('a', 'b');
        expect(vi.mocked(api.updateSession).mock.calls).toEqual([
            ['b', { isPinned: true, isBookmarked: true }],
            ['a', { isPinned: false, isBookmarked: false }],
        ]);
    });

    it('asks for nothing when there is neither', async () => {
        vi.mocked(api.getSession).mockResolvedValue({ session: row('a') });
        await moveThreadFlags('a', 'b');
        expect(api.updateSession).not.toHaveBeenCalled();
    });
});

describe('loadEarlierThreads', () => {
    const ids = (threads: readonly ChatSessionHistory[]) => threads.map((item) => item.session.sessionId);

    it('follows the chain, oldest first', async () => {
        serve(history('b', { continuedFrom: 'a', continuedBy: 'c' }), history('a', { continuedBy: 'b' }));
        expect(ids(await loadEarlierThreads(row('c', { continuedFrom: 'b' })))).toEqual(['a', 'b']);
    });

    it('reuses a saved copy only when it was saved after the thread was continued', async () => {
        serve(history('a', { continuedBy: 'b' }));
        vi.mocked(cache.readCachedHistory).mockResolvedValueOnce(history('a', { continuedBy: 'b' }));
        await loadEarlierThreads(row('b', { continuedFrom: 'a' }));
        expect(api.getSessionHistory).not.toHaveBeenCalled();

        vi.mocked(cache.readCachedHistory).mockResolvedValueOnce(history('a'));
        await loadEarlierThreads(row('b', { continuedFrom: 'a' }));
        expect(api.getSessionHistory).toHaveBeenCalledWith('a');
    });

    it('shows what loaded when an older thread fails', async () => {
        serve(history('b', { continuedFrom: 'a', continuedBy: 'c' }));
        expect(ids(await loadEarlierThreads(row('c', { continuedFrom: 'b' })))).toEqual(['b']);
    });
});

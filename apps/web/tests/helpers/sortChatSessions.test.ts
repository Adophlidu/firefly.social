import { describe, expect, it } from 'vitest';

import { groupChatSessions, resolveChatHistoryTimeGroup, sortChatSessions } from '#/helpers/sortChatSessions.js';

function row(sessionId: string, over: { isPinned?: boolean; pinnedAt?: string | null; updatedAt?: string } = {}) {
    return {
        sessionId,
        isPinned: over.isPinned ?? false,
        pinnedAt: over.pinnedAt ?? null,
        updatedAt: over.updatedAt ?? '2026-08-20T00:00:00.000Z',
    };
}

function localIso(year: number, month: number, day: number) {
    return new Date(year, month - 1, day, 15, 0, 0).toISOString();
}

describe('sortChatSessions', () => {
    it('keeps unpinned rows in their original order', () => {
        const sessions = [row('a'), row('b'), row('c')];
        expect(sortChatSessions(sessions).map((s) => s.sessionId)).toEqual(['a', 'b', 'c']);
    });

    it('lifts pinned rows above unpinned ones', () => {
        const sessions = [row('a'), row('b', { isPinned: true, pinnedAt: '2026-01-02T00:00:00.000Z' }), row('c')];
        expect(sortChatSessions(sessions).map((s) => s.sessionId)).toEqual(['b', 'a', 'c']);
    });

    it('orders pinned rows by pinnedAt descending', () => {
        const sessions = [
            row('old', { isPinned: true, pinnedAt: '2026-01-01T00:00:00.000Z' }),
            row('unpinned'),
            row('new', { isPinned: true, pinnedAt: '2026-01-03T00:00:00.000Z' }),
        ];
        expect(sortChatSessions(sessions).map((s) => s.sessionId)).toEqual(['new', 'old', 'unpinned']);
    });
});

describe('resolveChatHistoryTimeGroup', () => {
    const now = new Date(2026, 7, 20, 16, 0, 0);

    it('puts pinned rows in the pinned group regardless of updatedAt', () => {
        expect(
            resolveChatHistoryTimeGroup(
                row('p', { isPinned: true, pinnedAt: localIso(2026, 1, 1), updatedAt: localIso(2026, 7, 1) }),
                now,
            ),
        ).toBe('pinned');
    });

    it('buckets unpinned rows by local calendar distance from now', () => {
        expect(resolveChatHistoryTimeGroup(row('t', { updatedAt: localIso(2026, 8, 20) }), now)).toBe('today');
        expect(resolveChatHistoryTimeGroup(row('y', { updatedAt: localIso(2026, 8, 19) }), now)).toBe('yesterday');
        expect(resolveChatHistoryTimeGroup(row('w', { updatedAt: localIso(2026, 8, 13) }), now)).toBe('previous7Days');
        expect(resolveChatHistoryTimeGroup(row('m', { updatedAt: localIso(2026, 7, 21) }), now)).toBe('previous30Days');
        expect(resolveChatHistoryTimeGroup(row('o', { updatedAt: localIso(2026, 7, 20) }), now)).toBe('older');
    });
});

describe('groupChatSessions', () => {
    const now = new Date(2026, 7, 20, 16, 0, 0);

    it('omits empty groups and preserves order within a group', () => {
        const sessions = [
            row('today-a', { updatedAt: localIso(2026, 8, 20) }),
            row('yesterday', { updatedAt: localIso(2026, 8, 19) }),
            row('today-b', { updatedAt: localIso(2026, 8, 20) }),
        ];
        expect(groupChatSessions(sessions, now)).toEqual([
            { key: 'today', sessions: [sessions[0], sessions[2]] },
            { key: 'yesterday', sessions: [sessions[1]] },
        ]);
    });

    it('keeps pinned threads in their own group above time buckets', () => {
        const sessions = [
            row('today', { updatedAt: localIso(2026, 8, 20) }),
            row('pinned', { isPinned: true, pinnedAt: localIso(2026, 8, 1), updatedAt: localIso(2026, 7, 1) }),
        ];
        expect(groupChatSessions(sessions, now).map((group) => group.key)).toEqual(['pinned', 'today']);
    });
});

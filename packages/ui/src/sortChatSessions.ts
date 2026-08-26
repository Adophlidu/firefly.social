interface PinnableSession {
    readonly isPinned: boolean;
    readonly pinnedAt: string | null;
}

interface TimestampedSession extends PinnableSession {
    readonly updatedAt: string;
}

export type ChatHistoryTimeGroup = 'pinned' | 'today' | 'yesterday' | 'previous7Days' | 'previous30Days' | 'older';

const TIME_GROUP_ORDER: readonly ChatHistoryTimeGroup[] = [
    'pinned',
    'today',
    'yesterday',
    'previous7Days',
    'previous30Days',
    'older',
];

const MS_PER_DAY = 86_400_000;

/**
 * Pinned threads first (most recently pinned on top). Unpinned rows keep the
 * order the API returned — typically recency — so a pin/unpin only moves that
 * one row, not the rest of the list.
 */
export function sortChatSessions<T extends PinnableSession>(sessions: readonly T[]): T[] {
    return [...sessions].sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        if (!a.isPinned) return 0;
        return (b.pinnedAt ?? '').localeCompare(a.pinnedAt ?? '');
    });
}

function startOfLocalDayMs(date: Date): number {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function resolveChatHistoryTimeGroup(session: TimestampedSession, now: Date): ChatHistoryTimeGroup {
    if (session.isPinned) return 'pinned';
    const updated = new Date(session.updatedAt);
    if (Number.isNaN(updated.getTime())) return 'older';
    const dayDiff = Math.round((startOfLocalDayMs(now) - startOfLocalDayMs(updated)) / MS_PER_DAY);
    if (dayDiff <= 0) return 'today';
    if (dayDiff === 1) return 'yesterday';
    if (dayDiff <= 7) return 'previous7Days';
    if (dayDiff <= 30) return 'previous30Days';
    return 'older';
}

export function groupChatSessions<T extends TimestampedSession>(
    sessions: readonly T[],
    now = new Date(),
): Array<{ key: ChatHistoryTimeGroup; sessions: T[] }> {
    const buckets = new Map<ChatHistoryTimeGroup, T[]>();
    for (const session of sortChatSessions(sessions)) {
        const key = resolveChatHistoryTimeGroup(session, now);
        const bucket = buckets.get(key);
        if (bucket) bucket.push(session);
        else buckets.set(key, [session]);
    }

    return TIME_GROUP_ORDER.flatMap((key) => {
        const items = buckets.get(key);
        return items?.length ? [{ key, sessions: items }] : [];
    });
}

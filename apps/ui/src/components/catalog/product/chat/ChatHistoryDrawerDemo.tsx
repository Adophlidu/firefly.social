'use client';

import { ChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import type { ChatHistorySession } from '@dimensiondev/ui/ChatHistorySessionRow';
import { memo, useState } from 'react';

function hoursAgo(hours: number) {
    return new Date(Date.now() - hours * 60 * 60_000).toISOString();
}

function daysAgo(days: number) {
    return new Date(Date.now() - days * 24 * 60 * 60_000).toISOString();
}

const INITIAL_SESSIONS: ChatHistorySession[] = [
    {
        sessionId: 'pinned',
        title: 'What is Firefly?',
        isPinned: true,
        pinnedAt: hoursAgo(1),
        updatedAt: daysAgo(20),
    },
    {
        sessionId: 'today',
        title: 'Explain prediction markets',
        isPinned: false,
        pinnedAt: null,
        updatedAt: hoursAgo(2),
    },
    {
        sessionId: 'telegram',
        channel: 'telegram',
        title: 'Price check from Telegram',
        isPinned: false,
        pinnedAt: null,
        updatedAt: hoursAgo(5),
    },
    {
        sessionId: 'yesterday',
        title: null,
        isPinned: false,
        pinnedAt: null,
        updatedAt: hoursAgo(26),
    },
    {
        sessionId: 'week',
        title: 'How do I swap tokens?',
        isPinned: false,
        pinnedAt: null,
        updatedAt: daysAgo(4),
    },
];

const BOOKMARKED_SESSION_IDS = new Set(['today', 'yesterday']);

interface ChatHistoryDrawerDemoProps {
    /** No threads and no Bookmarks tab, like a new apps/chat account. */
    empty?: boolean;
    /** Opens on a blank chat the server has no row for yet, so the Chats tab pins a local New chat row. */
    blank?: boolean;
}

export const ChatHistoryDrawerDemo = memo(function ChatHistoryDrawerDemo({
    empty = false,
    blank = false,
}: ChatHistoryDrawerDemoProps) {
    const [open, setOpen] = useState(false);
    const [sessions, setSessions] = useState(empty ? [] : INITIAL_SESSIONS);
    const [activeId, setActiveId] = useState<string | null>(blank ? null : 'today');

    return (
        <>
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                {empty ? 'Open empty history' : blank ? 'Open history (blank chat)' : 'Open history'}
            </button>
            <ChatHistoryDrawer
                open={open}
                onClose={() => setOpen(false)}
                onNewChat={() => {
                    setActiveId(null);
                    setOpen(false);
                }}
                sessions={sessions}
                telegramTab
                bookmarks={
                    empty
                        ? undefined
                        : { sessions: sessions.filter((row) => BOOKMARKED_SESSION_IDS.has(row.sessionId)) }
                }
                activeSessionId={activeId}
                isBlankChatActive={blank ? activeId === null : undefined}
                streamingSessionId="yesterday"
                onSelect={(sessionId) => {
                    setActiveId(sessionId);
                    setOpen(false);
                }}
                onRename={(sessionId, title) => {
                    setSessions((current) =>
                        current.map((row) => (row.sessionId === sessionId ? { ...row, title } : row)),
                    );
                }}
                onPin={(sessionId, isPinned) => {
                    setSessions((current) =>
                        current.map((row) =>
                            row.sessionId === sessionId
                                ? { ...row, isPinned, pinnedAt: isPinned ? new Date().toISOString() : null }
                                : row,
                        ),
                    );
                }}
                onArchive={(sessionId) => {
                    setSessions((current) => current.filter((session) => session.sessionId !== sessionId));
                }}
                onDelete={(sessionId) => {
                    setSessions((current) => current.filter((row) => row.sessionId !== sessionId));
                    if (sessionId === activeId) setActiveId(null);
                }}
            />
        </>
    );
});

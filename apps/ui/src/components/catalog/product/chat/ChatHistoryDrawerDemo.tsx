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

const INITIAL_ARCHIVED: ChatHistorySession[] = [
    {
        sessionId: 'archived-1',
        title: 'Old portfolio review',
        isPinned: false,
        pinnedAt: null,
        updatedAt: daysAgo(40),
    },
    {
        sessionId: 'archived-2',
        title: 'Telegram bridge notes',
        channel: 'telegram',
        isPinned: false,
        pinnedAt: null,
        updatedAt: daysAgo(60),
    },
];

export const ChatHistoryDrawerDemo = memo(function ChatHistoryDrawerDemo() {
    const [open, setOpen] = useState(false);
    const [sessions, setSessions] = useState(INITIAL_SESSIONS);
    const [archivedSessions, setArchivedSessions] = useState(INITIAL_ARCHIVED);
    const [activeId, setActiveId] = useState<string | null>('today');

    return (
        <>
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open history
            </button>
            <ChatHistoryDrawer
                open={open}
                onClose={() => setOpen(false)}
                onNewChat={() => {
                    setActiveId(null);
                    setOpen(false);
                }}
                sessions={sessions}
                archivedSessions={archivedSessions}
                activeSessionId={activeId}
                streamingSessionId="yesterday"
                onSelect={(sessionId) => {
                    setActiveId(sessionId);
                    setOpen(false);
                }}
                onRename={(sessionId, title) => {
                    setSessions((current) =>
                        current.map((row) => (row.sessionId === sessionId ? { ...row, title } : row)),
                    );
                    setArchivedSessions((current) =>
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
                    setArchivedSessions((current) =>
                        current.map((row) =>
                            row.sessionId === sessionId
                                ? { ...row, isPinned, pinnedAt: isPinned ? new Date().toISOString() : null }
                                : row,
                        ),
                    );
                }}
                onArchive={(sessionId) => {
                    const row = sessions.find((session) => session.sessionId === sessionId);
                    setSessions((current) => current.filter((session) => session.sessionId !== sessionId));
                    if (row) {
                        setArchivedSessions((current) => [
                            { ...row, isPinned: false, pinnedAt: null },
                            ...current.filter((session) => session.sessionId !== sessionId),
                        ]);
                    }
                }}
                onDelete={(sessionId) => {
                    setSessions((current) => current.filter((row) => row.sessionId !== sessionId));
                    setArchivedSessions((current) => current.filter((row) => row.sessionId !== sessionId));
                    if (sessionId === activeId) setActiveId(null);
                }}
            />
        </>
    );
});

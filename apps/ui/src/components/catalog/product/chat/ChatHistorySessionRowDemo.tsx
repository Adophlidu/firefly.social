'use client';

import { type ChatHistorySession, ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';
import { memo, useState } from 'react';

const INITIAL_SESSIONS: ChatHistorySession[] = [
    {
        sessionId: '1',
        title: 'What is Firefly?',
        isPinned: true,
        pinnedAt: new Date(Date.now() - 60_000).toISOString(),
        updatedAt: new Date(Date.now() - 5 * 60_000).toISOString(),
    },
    {
        sessionId: '2',
        title: 'Explain prediction markets',
        isPinned: false,
        pinnedAt: null,
        updatedAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(),
    },
    {
        sessionId: '4',
        channel: 'telegram',
        title: 'BTC price from Telegram',
        isPinned: false,
        pinnedAt: null,
        updatedAt: new Date(Date.now() - 6 * 60 * 60_000).toISOString(),
    },
    {
        sessionId: '3',
        title: null,
        isPinned: false,
        pinnedAt: null,
        updatedAt: new Date(Date.now() - 26 * 60 * 60_000).toISOString(),
    },
];

export const ChatHistorySessionRowDemo = memo(function ChatHistorySessionRowDemo() {
    const [sessions, setSessions] = useState(INITIAL_SESSIONS);
    const [activeId, setActiveId] = useState('2');

    return (
        <ul className="w-full max-w-sm">
            {sessions.map((session) => (
                <ChatHistorySessionRow
                    key={session.sessionId}
                    session={session}
                    isActive={session.sessionId === activeId}
                    isStreaming={session.sessionId === '3'}
                    onSelect={setActiveId}
                    onRename={(sessionId, title) => {
                        setSessions((current) =>
                            current.map((row) => (row.sessionId === sessionId ? { ...row, title } : row)),
                        );
                    }}
                    onPin={(sessionId, isPinned) => {
                        setSessions((current) =>
                            current.map((row) =>
                                row.sessionId === sessionId
                                    ? {
                                          ...row,
                                          isPinned,
                                          pinnedAt: isPinned ? new Date().toISOString() : null,
                                      }
                                    : row,
                            ),
                        );
                    }}
                    onArchive={(sessionId) => {
                        setSessions((current) => current.filter((row) => row.sessionId !== sessionId));
                    }}
                    onDelete={(sessionId) => {
                        setSessions((current) => current.filter((row) => row.sessionId !== sessionId));
                    }}
                />
            ))}
        </ul>
    );
});

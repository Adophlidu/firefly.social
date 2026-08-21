'use client';

import PinnedIcon from '@dimensiondev/assets/pinned.svg';
import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { ChatHistoryDropdown } from '#/components/ChatHistoryDropdown.js';
import { useLocale } from '#/hooks/useLocale.js';
import type { ChatSessionRow } from '#/libs/ChatSessionsApi.js';

interface ChatHistorySessionRowProps {
    session: ChatSessionRow;
    isActive: boolean;
    isStreaming?: boolean;
    onSelect: (sessionId: string) => void;
    onRename: (sessionId: string, title: string) => void;
    onPin: (sessionId: string, isPinned: boolean) => void;
    onArchive: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
}

/**
 * One history row: hover reveals a pin button (sibling of the ellipsis) and an
 * ellipsis whose dropdown offers Rename, Archive, and Delete. Pinned rows live
 * in their own group, so the pin icon stays hover-only there too. Rename swaps
 * the row into an inline text input — Enter/blur commits, Escape cancels —
 * trimming and rejecting an empty or unchanged result. Ported from apps/chat's
 * own ChatHistorySessionRow.tsx now that the history drawer renders host-side
 * in apps/web.
 */
export const ChatHistorySessionRow = memo(function ChatHistorySessionRow({
    session,
    isActive,
    isStreaming = false,
    onSelect,
    onRename,
    onPin,
    onArchive,
    onDelete,
}: ChatHistorySessionRowProps) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const [draftTitle, setDraftTitle] = useState('');
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const locale = useLocale();
    const displayTitle = session.title ?? 'New conversation';

    useOnClickOutside([menuButtonRef, menuRef], () => setMenuOpen(false));

    useEffect(() => {
        if (isActive) setMenuOpen(false);
    }, [isActive]);

    useEffect(() => {
        if (!editing) return;
        inputRef.current?.focus();
        inputRef.current?.select();
    }, [editing]);

    const startRename = () => {
        setDraftTitle(displayTitle);
        setEditing(true);
        setMenuOpen(false);
    };

    const commitRename = () => {
        const trimmed = draftTitle.trim();
        setEditing(false);
        if (!trimmed || trimmed === displayTitle) return;
        onRename(session.sessionId, trimmed);
    };

    if (editing) {
        return (
            <li>
                {/* min-h-12 matches the title row (py-2.5 + 28px ellipsis button)
                    so swapping in the input does not shrink the list. */}
                <div className="flex min-h-12 w-full items-center rounded-xl bg-lightBg px-3 py-2.5">
                    <input
                        ref={inputRef}
                        type="text"
                        value={draftTitle}
                        maxLength={100}
                        className="h-5 min-w-0 flex-1 border-0 bg-transparent p-0 text-sm leading-5 text-main outline-none focus:ring-0"
                        onChange={(event) => setDraftTitle(event.target.value)}
                        onBlur={commitRename}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                commitRename();
                            } else if (event.key === 'Escape') {
                                event.preventDefault();
                                setEditing(false);
                            }
                        }}
                    />
                </div>
            </li>
        );
    }

    return (
        <li className="relative">
            <div
                role="button"
                tabIndex={0}
                className={classNames(
                    'group flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-left',
                    {
                        'bg-lightBg': isActive,
                    },
                )}
                aria-busy={isStreaming}
                onClick={() => onSelect(session.sessionId)}
                onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    onSelect(session.sessionId);
                }}
            >
                <span className="h-5 min-w-0 flex-1 truncate text-sm leading-5 text-main">{displayTitle}</span>
                <div className="grid shrink-0 grid-cols-1 grid-rows-1 items-center justify-items-end">
                    <span
                        className={classNames(
                            'col-start-1 row-start-1 flex items-center gap-1 whitespace-nowrap text-xs text-second',
                            {
                                invisible: menuOpen || (isActive && !isStreaming),
                                'group-hover:invisible': !isActive && !menuOpen,
                            },
                        )}
                    >
                        {isStreaming ? (
                            <>
                                <span aria-hidden="true">
                                    <LoadingIcon size={14} className="text-second" />
                                </span>
                                <Trans>Streaming…</Trans>
                            </>
                        ) : (
                            formatRelativeTime(session.updatedAt, { locale })
                        )}
                    </span>
                    <div
                        className={classNames('col-start-1 row-start-1 flex items-center', {
                            'pointer-events-none opacity-0': isActive,
                            'opacity-100': !isActive && menuOpen,
                            'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100':
                                !isActive && !menuOpen,
                        })}
                    >
                        <Tooltip content={session.isPinned ? <Trans>Unpin</Trans> : <Trans>Pin</Trans>} placement="top">
                            <button
                                type="button"
                                aria-label={session.isPinned ? 'Unpin' : 'Pin'}
                                className="shrink-0 rounded-full p-1 hover:bg-line"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    setMenuOpen(false);
                                    onPin(session.sessionId, !session.isPinned);
                                }}
                            >
                                <PinnedIcon width={16} height={16} className="text-second" />
                            </button>
                        </Tooltip>
                        <button
                            ref={menuButtonRef}
                            type="button"
                            aria-label="Session options"
                            aria-expanded={menuOpen}
                            className={classNames('shrink-0 rounded-full p-1 hover:bg-line', {
                                'bg-line': menuOpen,
                            })}
                            onClick={(event) => {
                                event.stopPropagation();
                                setMenuOpen((current) => !current);
                            }}
                        >
                            <EllipsisHorizontalIcon width={20} height={20} className="text-second" />
                        </button>
                    </div>
                </div>
            </div>
            {menuOpen && !isActive ? (
                <ChatHistoryDropdown
                    ref={menuRef}
                    onRename={startRename}
                    onArchive={() => {
                        setMenuOpen(false);
                        onArchive(session.sessionId);
                    }}
                    onDelete={() => {
                        setMenuOpen(false);
                        onDelete(session.sessionId);
                    }}
                />
            ) : null}
        </li>
    );
});

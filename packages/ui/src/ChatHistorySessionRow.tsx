'use client';

import PinnedIcon from '@dimensiondev/assets/pinned.svg';
import TelegramIcon from '@dimensiondev/assets/telegram.svg';
import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { ChatHistoryDropdown } from '@dimensiondev/ui/ChatHistoryDropdown';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { EllipsisHorizontalIcon } from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

export interface ChatHistorySession {
    sessionId: string;
    /** Where the thread came from; `"telegram"` gets a badge, anything else is this app. */
    channel?: string | null;
    title: string | null;
    isPinned: boolean;
    pinnedAt: string | null;
    updatedAt: string;
}

export interface ChatHistorySessionRowProps {
    session: ChatHistorySession;
    isActive: boolean;
    isStreaming?: boolean;
    onSelect: (sessionId: string) => void;
    onRename: (sessionId: string, title: string) => void;
    onPin: (sessionId: string, isPinned: boolean) => void;
    onArchive: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
}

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
    const { t, i18n } = useLingui();
    const [menuOpen, setMenuOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const [draftTitle, setDraftTitle] = useState('');
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const displayTitle = session.title ?? t`New conversation`;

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
                <div className="bg-lightBg flex min-h-12 w-full items-center rounded-xl px-3 py-2.5">
                    <input
                        ref={inputRef}
                        type="text"
                        value={draftTitle}
                        maxLength={100}
                        className="text-main h-5 min-w-0 flex-1 border-0 bg-transparent p-0 text-sm leading-5 outline-none focus:ring-0"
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
                {session.channel === 'telegram' ? (
                    <TelegramIcon width={16} height={16} className="shrink-0" role="img" aria-label="Telegram" />
                ) : null}
                <span className="text-main h-5 min-w-0 flex-1 truncate text-sm leading-5">{displayTitle}</span>
                <div className="grid shrink-0 grid-cols-1 grid-rows-1 items-center justify-items-end">
                    <span
                        className={classNames(
                            'text-second col-start-1 row-start-1 flex items-center gap-1 whitespace-nowrap text-xs',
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
                            formatRelativeTime(session.updatedAt, { locale: i18n.locale })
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
                        <Tooltip content={session.isPinned ? t`Unpin` : t`Pin`} placement="top">
                            <button
                                type="button"
                                aria-label={session.isPinned ? t`Unpin` : t`Pin`}
                                className="hover:bg-line flex size-7 shrink-0 items-center justify-center rounded-full"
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
                            aria-label={t`Session options`}
                            aria-expanded={menuOpen}
                            className={classNames(
                                'hover:bg-line flex size-7 shrink-0 items-center justify-center rounded-full',
                                {
                                    'bg-line': menuOpen,
                                },
                            )}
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

'use client';

import TelegramIcon from '@dimensiondev/assets/telegram.svg';
import { useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { PinIcon } from '@dimensiondev/icons/PinIcon';
import { UnpinIcon } from '@dimensiondev/icons/UnpinIcon';
import { ChatHistoryDropdown } from '@dimensiondev/ui/ChatHistoryDropdown';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { IconButton } from '#/IconButton.js';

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
    /** Omit to hide Pin / Unpin (e.g. the archived-history list). */
    onPin?: (sessionId: string, isPinned: boolean) => void;
    /** Omit to hide Archive in the row menu (e.g. the archived-history list). */
    onArchive?: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
    /** Telegram threads show a badge. A list that is only Telegram does not need it. */
    showChannelIcon?: boolean;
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
    showChannelIcon = true,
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
                        className="text-main h-5 min-w-0 flex-1 border-0 bg-transparent p-0 text-base leading-5 outline-none focus:ring-0 md:text-sm"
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
                className={cn(
                    'group flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-left',
                    {
                        'bg-lightBg': isActive,
                    },
                )}
                aria-busy={isStreaming}
                aria-current={isActive ? 'true' : undefined}
                onClick={() => onSelect(session.sessionId)}
                onKeyDown={(event) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    onSelect(session.sessionId);
                }}
            >
                {showChannelIcon && session.channel === 'telegram' ? (
                    <TelegramIcon width={16} height={16} className="shrink-0" role="img" aria-label="Telegram" />
                ) : null}
                <span className="text-main h-5 min-w-0 flex-1 truncate text-sm leading-5">{displayTitle}</span>
                <div className="grid shrink-0 grid-cols-1 grid-rows-1 items-center justify-items-end">
                    <span
                        className={cn(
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
                                    <LoadingIcon size="sm" className="text-second" />
                                </span>
                                <Trans>Streaming…</Trans>
                            </>
                        ) : (
                            formatRelativeTime(session.updatedAt, { locale: i18n.locale })
                        )}
                    </span>
                    <div
                        className={cn('col-start-1 row-start-1 flex items-center', {
                            'pointer-events-none opacity-0': isActive,
                            'opacity-100': !isActive && menuOpen,
                            'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100':
                                !isActive && !menuOpen,
                        })}
                    >
                        {onPin ? (
                            <Tooltip content={session.isPinned ? t`Unpin` : t`Pin`} placement="top">
                                <IconButton
                                    icon={session.isPinned ? UnpinIcon : PinIcon}
                                    label={session.isPinned ? t`Unpin` : t`Pin`}
                                    size="sm"
                                    shape="circle"
                                    iconProps={{ className: 'text-second' }}
                                    className="hover:bg-line active:bg-line"
                                    onClick={() => {
                                        setMenuOpen(false);
                                        onPin(session.sessionId, !session.isPinned);
                                    }}
                                />
                            </Tooltip>
                        ) : null}
                        <IconButton
                            ref={menuButtonRef}
                            icon={MoreIcon}
                            label={t`Session options`}
                            aria-expanded={menuOpen}
                            size="sm"
                            shape="circle"
                            iconProps={{ className: 'text-second' }}
                            className={cn('hover:bg-line active:bg-line', { 'bg-line': menuOpen })}
                            onClick={() => setMenuOpen((current) => !current)}
                        />
                    </div>
                </div>
            </div>
            {menuOpen && !isActive ? (
                <ChatHistoryDropdown
                    ref={menuRef}
                    onRename={startRename}
                    onArchive={
                        onArchive
                            ? () => {
                                  setMenuOpen(false);
                                  onArchive(session.sessionId);
                              }
                            : undefined
                    }
                    onDelete={() => {
                        setMenuOpen(false);
                        onDelete(session.sessionId);
                    }}
                />
            ) : null}
        </li>
    );
});

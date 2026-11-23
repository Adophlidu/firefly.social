'use client';

import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { GhostIcon } from '@dimensiondev/icons/GhostIcon';
import { LayersIcon } from '@dimensiondev/icons/LayersIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { MenuActionItem } from '@dimensiondev/ui/MenuActionItem';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { ChatFullscreenButton } from '#/components/ChatFullscreenButton.js';
import { requestHostFullscreen } from '#/lib/iframeBridge.js';

const TITLE_MAX_LENGTH = 100;

const TEXT_BUTTON_CLASS_NAME =
    'flex items-center gap-2 rounded-full p-1.5 text-medium font-bold leading-[22px] text-main hover:bg-lightBg md:px-3';

interface ChatHeaderThread {
    /** Null until the backend names the thread. */
    title: string | null;
    /** The thread has a session id, so the title menu has something to act on. */
    hasSession: boolean;
    /** Archived or Telegram. */
    isReadOnly: boolean;
    isArchived: boolean;
    isBookmarked: boolean;
    canShare: boolean;
    /** The whole-chat share is running. */
    isShareLoading: boolean;
    /** Any share is running, a single reply's included. */
    isShareBusy: boolean;
    isBookmarkBusy: boolean;
    onRename: (title: string) => void;
    onShare: () => void;
    onToggleBookmark: () => void;
    onArchive: () => void;
    onDelete: () => void;
}

interface ChatHeaderProps {
    /** A private chat: the bar keeps fullscreen and the way out, and hides history, artifacts and settings. */
    isIncognito: boolean;
    /** Null on a blank chat. */
    thread: ChatHeaderThread | null;
    /** The host owns Settings and the archive and delete confirmations; a standalone load has neither. */
    embedded: boolean;
    /** The host has lifted this frame over its app shell. */
    isFullscreen: boolean;
    onNewChat: () => void;
    onOpenHistory: () => void;
    onOpenArtifacts: () => void;
    onOpenSettings: () => void;
    onEnterIncognito: () => void;
    onExitIncognito: () => void;
}

export const ChatHeader = memo(function ChatHeader({
    isIncognito,
    thread,
    embedded,
    isFullscreen,
    onNewChat,
    onOpenHistory,
    onOpenArtifacts,
    onOpenSettings,
    onEnterIncognito,
    onExitIncognito,
}: ChatHeaderProps) {
    const { t } = useLingui();
    // The control lives on a blank page. Incognito is still that page: it keeps fullscreen.
    // A real thread leaves it, because the control goes away with the blank header.
    const showFullscreen = embedded && (isIncognito || !thread);
    useEffect(() => {
        if (showFullscreen || !isFullscreen) return;
        requestHostFullscreen(false);
    }, [showFullscreen, isFullscreen]);

    const fullscreenButton = showFullscreen ? <ChatFullscreenButton isFullscreen={isFullscreen} /> : null;

    const moreMenu = (
        <MoreActionMenu
            tooltip={t`More`}
            buttonClassName="size-8 justify-center rounded-lg text-main hover:bg-lightBg"
            button={<MoreIcon className="size-5" />}
        >
            <MenuGroup className="min-w-44">
                <MenuActionItem icon={<LayersIcon className="size-4" />} onSelect={onOpenArtifacts}>
                    <Trans>Artifacts</Trans>
                </MenuActionItem>
                {embedded ? (
                    <MenuActionItem icon={<SettingsIcon className="size-4" />} onSelect={onOpenSettings}>
                        <Trans>Settings</Trans>
                    </MenuActionItem>
                ) : null}
            </MenuGroup>
        </MoreActionMenu>
    );

    if (isIncognito) {
        return (
            // Same height and slots as the blank header below, so the composer and the toggle hold across modes.
            <div className="flex h-[66px] items-center justify-between gap-3 px-4 md:px-6">
                {fullscreenButton}
                <div className="ml-auto flex items-center gap-3">
                    <button
                        type="button"
                        aria-pressed
                        className={cn(TEXT_BUTTON_CLASS_NAME, 'text-fireflyBrand')}
                        onClick={onExitIncognito}
                    >
                        <GhostIcon width={20} height={20} variant="filled" />
                        <span className="max-md:sr-only">
                            <Trans>Incognito</Trans>
                        </span>
                    </button>
                </div>
            </div>
        );
    }

    if (!thread) {
        return (
            // Fixed height, shared with the incognito bar above.
            <div className="flex h-[66px] items-center justify-between gap-3 px-4 md:px-6">
                {fullscreenButton}
                <div className="ml-auto flex items-center gap-3">
                    <button type="button" className={TEXT_BUTTON_CLASS_NAME} onClick={onOpenHistory}>
                        <ClockIcon width={20} height={20} />
                        <span className="max-md:sr-only">
                            <Trans>History</Trans>
                        </span>
                    </button>
                    <button type="button" className={TEXT_BUTTON_CLASS_NAME} onClick={onEnterIncognito}>
                        <GhostIcon width={20} height={20} />
                        <span className="max-md:sr-only">
                            <Trans>Incognito</Trans>
                        </span>
                    </button>
                    {moreMenu}
                </div>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between gap-3 p-4 md:px-6">
            <ChatHeaderTitle thread={thread} embedded={embedded} />
            <div className="ml-auto flex shrink-0 items-center gap-3">
                {thread.isReadOnly ? null : (
                    <IconButton
                        icon={ShareIcon}
                        label={t`Share`}
                        className="text-main"
                        loading={thread.isShareLoading}
                        disabled={!thread.canShare || thread.isShareBusy}
                        onClick={thread.onShare}
                    />
                )}
                {thread.isReadOnly ? null : (
                    <IconButton
                        icon={BookmarkIcon}
                        label={thread.isBookmarked ? t`Remove bookmark` : t`Bookmark`}
                        className="text-main"
                        iconProps={thread.isBookmarked ? { variant: 'filled' } : undefined}
                        aria-pressed={thread.isBookmarked}
                        disabled={!thread.canShare || thread.isBookmarkBusy}
                        onClick={thread.onToggleBookmark}
                    />
                )}
                <IconButton icon={ClockIcon} label={t`History`} className="text-main" onClick={onOpenHistory} />
                <IconButton icon={EditSquareIcon} label={t`New chat`} className="text-main" onClick={onNewChat} />
                {moreMenu}
            </div>
        </div>
    );
});

function ChatHeaderTitle({ thread, embedded }: { thread: ChatHeaderThread; embedded: boolean }) {
    const { t } = useLingui();
    const title = thread.title ?? t`New chat`;
    const inputRef = useRef<HTMLInputElement>(null);
    const [draftTitle, setDraftTitle] = useState<string | null>(null);
    const isEditing = draftTitle !== null;

    useEffect(() => {
        if (!isEditing) return;
        // The menu hands focus back to its trigger as it closes; take it after that.
        const frame = requestAnimationFrame(() => inputRef.current?.select());
        return () => cancelAnimationFrame(frame);
    }, [isEditing]);

    const startRename = () => setDraftTitle(thread.title ?? '');

    const commitRename = () => {
        const trimmed = draftTitle?.trim();
        setDraftTitle(null);
        if (trimmed && trimmed !== thread.title) thread.onRename(trimmed);
    };

    if (isEditing) {
        // The hidden mirror sizes the shared grid cell, so the input grows with its text.
        return (
            <div className="-ml-2 inline-grid min-w-16 max-w-sm">
                <span
                    aria-hidden
                    className="invisible col-start-1 row-start-1 truncate whitespace-pre px-2 text-medium font-bold leading-[22px]"
                >
                    {draftTitle || ' '}
                </span>
                <input
                    ref={inputRef}
                    type="text"
                    aria-label={t`Chat title`}
                    value={draftTitle}
                    maxLength={TITLE_MAX_LENGTH}
                    className="col-start-1 row-start-1 h-[30px] w-full min-w-0 rounded-lg border-0 bg-lightBg px-2 text-medium font-bold leading-[22px] text-main outline-none focus:ring-0"
                    onChange={(event) => setDraftTitle(event.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                            event.preventDefault();
                            commitRename();
                        } else if (event.key === 'Escape') {
                            event.preventDefault();
                            setDraftTitle(null);
                        }
                    }}
                />
            </div>
        );
    }

    if (!thread.hasSession) {
        return <h1 className="min-w-0 truncate text-medium font-bold leading-[22px] text-main">{title}</h1>;
    }

    return (
        <div className="-ml-2 flex min-w-0 items-center gap-0.5">
            <button
                type="button"
                title={t`Rename`}
                className="min-w-0 truncate rounded-lg px-2 py-1 text-left text-medium font-bold leading-[22px] text-main hover:bg-lightBg"
                onClick={startRename}
            >
                {title}
            </button>
            <MoreActionMenu
                className="shrink-0"
                buttonClassName="size-[30px] justify-center rounded-lg text-second hover:bg-lightBg"
                buttonProps={{ 'aria-label': t`More` }}
                button={<ChevronDownIcon width={14} height={14} strokeWidth={2.5} />}
            >
                <MenuGroup anchor={{ to: 'bottom start', gap: 4 }} className="min-w-44">
                    <MenuActionItem icon={<EditIcon className="size-4" />} onSelect={startRename}>
                        <Trans>Rename</Trans>
                    </MenuActionItem>
                    {!embedded || thread.isArchived ? null : (
                        <MenuActionItem icon={<ArchiveIcon className="size-4" />} onSelect={thread.onArchive}>
                            <Trans>Archive</Trans>
                        </MenuActionItem>
                    )}
                    {embedded ? (
                        <MenuActionItem danger icon={<DeleteIcon className="size-4" />} onSelect={thread.onDelete}>
                            <Trans>Delete</Trans>
                        </MenuActionItem>
                    ) : null}
                </MenuGroup>
            </MoreActionMenu>
        </div>
    );
}

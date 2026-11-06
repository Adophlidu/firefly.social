'use client';

import { resolveAiQuotaUsage } from '@dimensiondev/ai-quota/helpers';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { ChartBarIcon } from '@dimensiondev/icons/ChartBarIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { DeleteIcon } from '@dimensiondev/icons/DeleteIcon';
import { EditIcon } from '@dimensiondev/icons/EditIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { LayersIcon } from '@dimensiondev/icons/LayersIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { SettingsIcon } from '@dimensiondev/icons/SettingsIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { MenuActionItem } from '@dimensiondev/ui/MenuActionItem';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useRef, useState } from 'react';

import { aiQuotaClient } from '#/lib/aiQuotaClient.js';

const TITLE_MAX_LENGTH = 100;

export interface ChatHeaderThread {
    /** Null until the backend names the thread. */
    title: string | null;
    /** The thread has a session id, so the actions below have something to act on. */
    hasSession: boolean;
    /** Archived or Telegram. */
    isReadOnly: boolean;
    isArchived: boolean;
    isBookmarked: boolean;
    canShare: boolean;
    isShareBusy: boolean;
    isBookmarkBusy: boolean;
    onRename: (title: string) => void;
    onShare: () => void;
    onToggleBookmark: () => void;
    onArchive: () => void;
    onDelete: () => void;
}

interface ChatHeaderProps {
    /** Null on a blank chat. */
    thread: ChatHeaderThread | null;
    /** The host owns Settings and Usage; a standalone load has no page to open. */
    embedded: boolean;
    onNewChat: () => void;
    onOpenHistory: () => void;
    onOpenArtifacts: () => void;
    onOpenSettings: (section?: 'usage') => void;
}

/** The left side acts on this conversation, the right side on the whole product. */
export const ChatHeader = memo(function ChatHeader({
    thread,
    embedded,
    onNewChat,
    onOpenHistory,
    onOpenArtifacts,
    onOpenSettings,
}: ChatHeaderProps) {
    const { t } = useLingui();

    return (
        <div className="flex items-center justify-between gap-3 p-4 md:px-6">
            {thread ? <ChatHeaderTitle thread={thread} /> : null}
            <div className="ml-auto flex shrink-0 items-center gap-3">
                {thread ? (
                    <IconButton icon={EditSquareIcon} label={t`New chat`} className="text-main" onClick={onNewChat} />
                ) : null}
                <IconButton icon={ClockIcon} label={t`History`} className="text-main" onClick={onOpenHistory} />
                <MoreActionMenu
                    tooltip={t`More`}
                    buttonClassName="size-8 justify-center rounded-lg text-main hover:bg-lightBg"
                    button={<MoreIcon className="size-5" />}
                >
                    {() => {
                        const quota = embedded ? aiQuotaClient.peekQuota() : undefined;
                        const usedPercent = quota ? resolveAiQuotaUsage(quota).usedPercent : null;
                        return (
                            <MenuGroup className="min-w-44">
                                <MenuActionItem icon={<LayersIcon className="size-4" />} onSelect={onOpenArtifacts}>
                                    <Trans>Artifacts</Trans>
                                </MenuActionItem>
                                {embedded ? (
                                    <MenuActionItem
                                        icon={<ChartBarIcon className="size-4" />}
                                        onSelect={() => onOpenSettings('usage')}
                                    >
                                        <span className="flex items-center gap-3">
                                            <Trans>Usage</Trans>
                                            {usedPercent === null || usedPercent === undefined ? null : (
                                                <span className="font-normal text-second">{usedPercent}%</span>
                                            )}
                                        </span>
                                    </MenuActionItem>
                                ) : null}
                                {embedded ? (
                                    <MenuActionItem
                                        icon={<SettingsIcon className="size-4" />}
                                        onSelect={() => onOpenSettings()}
                                    >
                                        <Trans>Settings</Trans>
                                    </MenuActionItem>
                                ) : null}
                            </MenuGroup>
                        );
                    }}
                </MoreActionMenu>
            </div>
        </div>
    );
});

function ChatHeaderTitle({ thread }: { thread: ChatHeaderThread }) {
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

    const commitRename = () => {
        const trimmed = draftTitle?.trim();
        setDraftTitle(null);
        if (trimmed && trimmed !== thread.title) thread.onRename(trimmed);
    };

    if (isEditing) {
        return (
            <input
                ref={inputRef}
                type="text"
                aria-label={t`Chat title`}
                value={draftTitle}
                maxLength={TITLE_MAX_LENGTH}
                className="h-8 w-full min-w-0 max-w-sm rounded-lg border-0 bg-lightBg px-2 text-medium font-bold text-main outline-none focus:ring-0"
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
        );
    }

    const titleText = (
        <>
            <span className="min-w-0 truncate">{title}</span>
            {thread.isBookmarked ? (
                <BookmarkIcon
                    variant="filled"
                    width={14}
                    height={14}
                    className="shrink-0"
                    role="img"
                    aria-label={t`Bookmarked`}
                />
            ) : null}
        </>
    );

    if (!thread.hasSession) {
        return (
            <div className="flex min-w-0 items-center gap-1.5 text-medium font-bold leading-[22px] text-main">
                {titleText}
            </div>
        );
    }

    return (
        <MoreActionMenu
            className="-ml-2 min-w-0"
            buttonClassName="min-w-0 max-w-full shrink gap-1.5 rounded-lg px-2 py-1 text-medium font-bold leading-[22px] text-main hover:bg-lightBg"
            buttonProps={{ 'aria-label': title }}
            button={
                <>
                    {titleText}
                    <ChevronDownIcon width={14} height={14} strokeWidth={2.5} className="shrink-0 text-second" />
                </>
            }
        >
            <MenuGroup anchor={{ to: 'bottom start', gap: 4 }} className="min-w-44">
                {thread.isReadOnly ? null : (
                    <MenuActionItem
                        icon={<ShareIcon className="size-4" />}
                        disabled={!thread.canShare || thread.isShareBusy}
                        onSelect={thread.onShare}
                    >
                        <Trans>Share</Trans>
                    </MenuActionItem>
                )}
                {thread.isReadOnly ? null : (
                    <MenuActionItem
                        icon={<BookmarkIcon variant={thread.isBookmarked ? 'filled' : undefined} className="size-4" />}
                        disabled={!thread.canShare || thread.isBookmarkBusy}
                        onSelect={thread.onToggleBookmark}
                    >
                        {thread.isBookmarked ? <Trans>Remove bookmark</Trans> : <Trans>Bookmark</Trans>}
                    </MenuActionItem>
                )}
                <MenuActionItem
                    icon={<EditIcon className="size-4" />}
                    onSelect={() => setDraftTitle(thread.title ?? '')}
                >
                    <Trans>Rename</Trans>
                </MenuActionItem>
                {thread.isArchived ? null : (
                    <MenuActionItem icon={<ArchiveIcon className="size-4" />} onSelect={thread.onArchive}>
                        <Trans>Archive</Trans>
                    </MenuActionItem>
                )}
                <MenuActionItem danger icon={<DeleteIcon className="size-4" />} onSelect={thread.onDelete}>
                    <Trans>Delete</Trans>
                </MenuActionItem>
            </MenuGroup>
        </MoreActionMenu>
    );
}

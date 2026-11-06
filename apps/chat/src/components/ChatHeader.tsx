'use client';

import { BookmarkIcon } from '@dimensiondev/icons/BookmarkIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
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
import { memo } from 'react';

const TEXT_BUTTON_CLASS_NAME =
    'flex items-center gap-2 rounded-full p-1.5 text-medium font-bold leading-[22px] text-main hover:bg-lightBg md:px-3';

export interface ChatHeaderThread {
    /** Null until the backend names the thread. */
    title: string | null;
    /** Archived or Telegram. */
    isReadOnly: boolean;
    isBookmarked: boolean;
    canShare: boolean;
    /** The whole-chat share is running. */
    isShareLoading: boolean;
    /** Any share is running, a single reply's included. */
    isShareBusy: boolean;
    isBookmarkBusy: boolean;
    onShare: () => void;
    onToggleBookmark: () => void;
}

interface ChatHeaderProps {
    /** Null on a blank chat. */
    thread: ChatHeaderThread | null;
    /** The host owns Settings; a standalone load has no page to open. */
    embedded: boolean;
    onNewChat: () => void;
    onOpenHistory: () => void;
    onOpenArtifacts: () => void;
    onOpenSettings: () => void;
}

export const ChatHeader = memo(function ChatHeader({
    thread,
    embedded,
    onNewChat,
    onOpenHistory,
    onOpenArtifacts,
    onOpenSettings,
}: ChatHeaderProps) {
    const { t } = useLingui();

    if (!thread) {
        return (
            <div className="flex items-center justify-end gap-3 p-4 md:px-6">
                <button type="button" className={TEXT_BUTTON_CLASS_NAME} onClick={onOpenHistory}>
                    <ClockIcon width={20} height={20} />
                    <span className="max-md:sr-only">
                        <Trans>History</Trans>
                    </span>
                </button>
                <button type="button" className={TEXT_BUTTON_CLASS_NAME} onClick={onOpenArtifacts}>
                    <LayersIcon width={20} height={20} />
                    <span className="max-md:sr-only">
                        <Trans>Artifacts</Trans>
                    </span>
                </button>
                {embedded ? (
                    <button type="button" className={TEXT_BUTTON_CLASS_NAME} onClick={onOpenSettings}>
                        <SettingsIcon width={20} height={20} />
                        <span className="max-md:sr-only">
                            <Trans>Settings</Trans>
                        </span>
                    </button>
                ) : null}
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between gap-3 p-4 md:px-6">
            <h1 className="min-w-0 truncate text-medium font-bold leading-[22px] text-main">
                {thread.title ?? t`New chat`}
            </h1>
            <div className="ml-auto flex shrink-0 items-center gap-3">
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
                <IconButton icon={EditSquareIcon} label={t`New chat`} className="text-main" onClick={onNewChat} />
                <IconButton icon={ClockIcon} label={t`History`} className="text-main" onClick={onOpenHistory} />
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
            </div>
        </div>
    );
});

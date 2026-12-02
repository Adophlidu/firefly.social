'use client';

import { ArrowUpIcon } from '@dimensiondev/icons/ArrowUpIcon';
import { BookOpenIcon } from '@dimensiondev/icons/BookOpenIcon';
import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { CopyIcon } from '@dimensiondev/icons/CopyIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { ShareIcon } from '@dimensiondev/icons/ShareIcon';
import { ThumbDownIcon } from '@dimensiondev/icons/ThumbDownIcon';
import { ThumbUpIcon } from '@dimensiondev/icons/ThumbUpIcon';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import {
    type FormEvent,
    type KeyboardEvent,
    memo,
    type MouseEvent,
    type ReactNode,
    useEffect,
    useRef,
    useState,
} from 'react';

import { LoadingIcon } from '#/LoadingIcon.js';
import { MenuGroup } from '#/MenuGroup.js';
import { MenuListItem } from '#/MenuListItem.js';
import { MoreActionMenu } from '#/MoreActionMenu.js';
import { Tooltip } from '#/Tooltip.js';

export type MessageFeedback = 'like' | 'dislike';

/** Matches firefly_agent's FEEDBACK_COMMENT_MAX_LENGTH. */
export const FEEDBACK_COMMENT_MAX_LENGTH = 2000;

export interface MessageActionsProps {
    text: string;
    copyLabel: string;
    copiedLabel: string;
    shareLabel?: string;
    /** Replaces the share glyph with a spinner while a share link is being created. */
    shareLoading?: boolean;
    /** Disables share without a spinner (e.g. another share is already in flight). */
    shareDisabled?: boolean;
    reloadLabel?: string;
    /** Like and dislike show only when both labels are given. */
    likeLabel?: string;
    dislikeLabel?: string;
    /** Preset dislike reasons. With `onFeedbackComment`, 👎 opens a menu instead of rating at once. */
    dislikeReasons?: readonly string[];
    /** Placeholder for the free-text row under the presets. */
    dislikeCommentPlaceholder?: string;
    onShare?: () => void;
    onReload?: () => void;
    /** Controlled selection. Omit to let the buttons keep their own state. */
    feedback?: MessageFeedback | null;
    /** Called with the new selection, or null when it is cleared. */
    onFeedback?: (feedback: MessageFeedback | null) => void;
    /**
     * Confirmed dislike reason (preset or free text). The host should PUT
     * `{ rating: "dislike", comment }` once; opening the menu alone does not rate.
     */
    onFeedbackComment?: (comment: string) => void;
    /** Label of the ⋯ menu button. The menu shows when it has a time row or a View sources item. */
    moreLabel?: string;
    /** Read-only first row of the ⋯ menu, e.g. "Today, 2:08 PM". */
    timeLabel?: string;
    /** `dateTime` of the time row (ISO string). */
    timeDateTime?: string;
    viewSourcesLabel?: string;
    onViewSources?: () => void;
    className?: string;
}

function ActionIconButton({
    label,
    onClick,
    pressed,
    disabled,
    children,
}: {
    label: string;
    onClick: () => void;
    pressed?: boolean;
    disabled?: boolean;
    children: ReactNode;
}) {
    return (
        <Tooltip content={label} placement="bottom">
            <button
                type="button"
                aria-label={label}
                aria-pressed={pressed}
                aria-busy={disabled || undefined}
                disabled={disabled}
                className={cn(
                    'hover:bg-lightBg hover:text-main rounded p-1.5 disabled:cursor-not-allowed disabled:opacity-50',
                    pressed ? 'text-main' : 'text-second',
                )}
                onClick={onClick}
            >
                {children}
            </button>
        </Tooltip>
    );
}

const iconButtonClass = (pressed: boolean) =>
    cn(
        'hover:bg-lightBg hover:text-main rounded p-1.5 disabled:cursor-not-allowed disabled:opacity-50',
        pressed ? 'text-main' : 'text-second',
    );

export const MessageActions = memo(function MessageActions({
    text,
    copyLabel,
    copiedLabel,
    shareLabel,
    shareLoading = false,
    shareDisabled = false,
    reloadLabel,
    likeLabel,
    dislikeLabel,
    dislikeReasons = [],
    dislikeCommentPlaceholder,
    onShare,
    onReload,
    feedback: controlledFeedback,
    onFeedback,
    onFeedbackComment,
    moreLabel,
    timeLabel,
    timeDateTime,
    viewSourcesLabel,
    onViewSources,
    className,
}: MessageActionsProps) {
    const [copied, setCopied] = useState(false);
    const [localFeedback, setLocalFeedback] = useState<MessageFeedback | null>(null);
    const feedback = controlledFeedback === undefined ? localFeedback : controlledFeedback;
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    // Keep the reason menu mounted while it is open even after the thumb flips to filled,
    // so the panel is not torn down on confirm.
    const [reasonMenuHeld, setReasonMenuHeld] = useState(false);
    const [commentDraft, setCommentDraft] = useState('');

    useEffect(
        () => () => {
            if (timerRef.current !== null) clearTimeout(timerRef.current);
        },
        [],
    );

    const handleCopy = () => {
        if (copied) return;
        void navigator.clipboard.writeText(text).then(() => {
            setCopied(true);
            timerRef.current = setTimeout(() => setCopied(false), 1000);
        });
    };

    const toggleFeedback = (value: MessageFeedback) => {
        const next = feedback === value ? null : value;
        setLocalFeedback(next);
        onFeedback?.(next);
    };

    const confirmDislike = (raw: string, close: () => void) => {
        const comment = raw.trim().slice(0, FEEDBACK_COMMENT_MAX_LENGTH);
        if (!comment) return;
        setLocalFeedback('dislike');
        onFeedbackComment?.(comment);
        setCommentDraft('');
        close();
    };

    const handleCommentSubmit = (event: FormEvent<HTMLFormElement>, close: () => void) => {
        event.preventDefault();
        event.stopPropagation();
        confirmDislike(commentDraft, close);
    };

    const stopMenuKeys = (event: KeyboardEvent) => {
        event.stopPropagation();
    };

    const showCopy = Boolean(text);
    const showShare = Boolean(onShare && shareLabel);
    const showReload = Boolean(onReload && reloadLabel);
    const showFeedback = Boolean(likeLabel && dislikeLabel);
    const showDislikeReasons = Boolean(onFeedbackComment) && dislikeReasons.length > 0 && Boolean(dislikeLabel);
    // Reason menu while not yet disliked, or while the open panel is still held after confirm.
    const useDislikeMenu = showDislikeReasons && (feedback !== 'dislike' || reasonMenuHeld);
    const dislikePressed = feedback === 'dislike' || reasonMenuHeld;

    const showViewSources = Boolean(onViewSources && viewSourcesLabel);
    const showMore = Boolean(moreLabel) && (Boolean(timeLabel) || showViewSources);

    if (!showCopy && !showShare && !showReload && !showFeedback && !showMore) return null;

    const copyButtonLabel = copied ? copiedLabel : copyLabel;

    const dislikeIcon = dislikePressed ? (
        <ThumbDownIcon variant="filled" width={16} height={16} />
    ) : (
        <ThumbDownIcon width={16} height={16} />
    );

    return (
        <div className={cn('flex items-center gap-1', className)}>
            {onReload && reloadLabel ? (
                <ActionIconButton label={reloadLabel} onClick={onReload}>
                    <ReloadIcon width={17} height={17} />
                </ActionIconButton>
            ) : null}
            {showCopy ? (
                <ActionIconButton label={copyButtonLabel} onClick={handleCopy}>
                    {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                </ActionIconButton>
            ) : null}
            {onShare && shareLabel ? (
                <ActionIconButton label={shareLabel} onClick={onShare} disabled={shareLoading || shareDisabled}>
                    {shareLoading ? <LoadingIcon size="sm" /> : <ShareIcon width={16} height={16} />}
                </ActionIconButton>
            ) : null}
            {likeLabel && dislikeLabel && feedback !== 'dislike' ? (
                <ActionIconButton
                    label={likeLabel}
                    pressed={feedback === 'like'}
                    onClick={() => toggleFeedback('like')}
                >
                    {feedback === 'like' ? (
                        <ThumbUpIcon variant="filled" width={16} height={16} />
                    ) : (
                        <ThumbUpIcon width={16} height={16} />
                    )}
                </ActionIconButton>
            ) : null}
            {likeLabel && dislikeLabel && feedback !== 'like' ? (
                useDislikeMenu ? (
                    <MoreActionMenu
                        menuAs="span"
                        tooltip={dislikeLabel}
                        tooltipProps={{ placement: 'bottom' }}
                        button={dislikeIcon}
                        buttonProps={{
                            'aria-label': dislikeLabel,
                            'aria-pressed': dislikePressed,
                            className: iconButtonClass(dislikePressed),
                        }}
                        onMenuOpenChange={(open) => {
                            setReasonMenuHeld(open);
                            if (!open) setCommentDraft('');
                        }}
                    >
                        {({ close }) => (
                            <MenuGroup dense anchor="bottom start" className="mt-1 min-w-56">
                                {dislikeReasons.map((reason) => (
                                    <MenuItem key={reason}>
                                        {({ close: closeItem }) => (
                                            <MenuListItem
                                                title={reason}
                                                onClick={() => confirmDislike(reason, closeItem)}
                                            />
                                        )}
                                    </MenuItem>
                                ))}
                                <form
                                    className="border-line flex items-center gap-1 border-t px-2 py-1.5"
                                    onSubmit={(event) => handleCommentSubmit(event, close)}
                                    onClick={(event: MouseEvent) => event.stopPropagation()}
                                >
                                    <input
                                        type="text"
                                        value={commentDraft}
                                        maxLength={FEEDBACK_COMMENT_MAX_LENGTH}
                                        placeholder={dislikeCommentPlaceholder}
                                        aria-label={dislikeCommentPlaceholder}
                                        className="text-main placeholder:text-second border-fieldBorder focus-visible:ring-highlight min-w-0 grow rounded-lg border bg-transparent px-2 py-1 text-base leading-[18px] outline-none focus-visible:ring-2 md:text-[13px]"
                                        onChange={(event) => setCommentDraft(event.target.value)}
                                        onKeyDown={stopMenuKeys}
                                    />
                                    <button
                                        type="submit"
                                        aria-label={dislikeCommentPlaceholder}
                                        disabled={!commentDraft.trim()}
                                        className="text-second hover:text-main disabled:text-third rounded p-1 disabled:cursor-not-allowed"
                                    >
                                        <ArrowUpIcon width={14} height={14} />
                                    </button>
                                </form>
                            </MenuGroup>
                        )}
                    </MoreActionMenu>
                ) : (
                    <ActionIconButton
                        label={dislikeLabel}
                        pressed={feedback === 'dislike'}
                        onClick={() => toggleFeedback('dislike')}
                    >
                        {dislikeIcon}
                    </ActionIconButton>
                )
            ) : null}
            {showMore ? (
                <MoreActionMenu
                    menuAs="span"
                    tooltip={moreLabel}
                    tooltipProps={{ placement: 'bottom' }}
                    button={<MoreIcon width={16} height={16} />}
                    buttonProps={{ 'aria-label': moreLabel, className: iconButtonClass(false) }}
                >
                    <MenuGroup dense anchor="bottom start" className="mt-1 min-w-48">
                        {timeLabel ? (
                            // Plain row, not a MenuItem: it cannot be focused or chosen.
                            <time
                                dateTime={timeDateTime}
                                className="text-second cursor-default select-none px-3 py-1.5 text-[13px] leading-[18px]"
                            >
                                {timeLabel}
                            </time>
                        ) : null}
                        {onViewSources && viewSourcesLabel ? (
                            <MenuItem>
                                {({ close }) => (
                                    <MenuListItem
                                        icon={<BookOpenIcon width={16} height={16} className="text-main shrink-0" />}
                                        title={viewSourcesLabel}
                                        onClick={() => {
                                            close();
                                            onViewSources();
                                        }}
                                    />
                                )}
                            </MenuItem>
                        ) : null}
                    </MenuGroup>
                </MoreActionMenu>
            ) : null}
        </div>
    );
});

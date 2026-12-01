import { type SocialSource, Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { cn } from '@dimensiondev/utils/cn';
import { compact, values } from 'lodash-es';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ChannelSearchPanel } from '#/components/Compose/ChannelSearchPanel.js';
import { AddThread } from '#/components/Compose/ComposeActions/AddThread.js';
import { ChooseChannelAction } from '#/components/Compose/ComposeActions/ChannelAction.js';
import {
    ComposeActionPopover,
    type ComposeActionPopoverAnchor,
} from '#/components/Compose/ComposeActions/ComposeActionPopover.js';
import { EmojiAction } from '#/components/Compose/ComposeActions/EmojiAction.js';
import { MediaAction } from '#/components/Compose/ComposeActions/MediaAction.js';
import { PlatformAction } from '#/components/Compose/ComposeActions/PlatformAction.js';
import { RedPacketAction } from '#/components/Compose/ComposeActions/RedPacketAction.js';
import { ReplyRestrictionAction } from '#/components/Compose/ComposeActions/ReplyRestrictionAction.js';
import {
    TakeAccountAction,
    TakeAccountPanel,
    useCanSwitchTakeAccount,
} from '#/components/Compose/ComposeActions/TakeAccountAction.js';
import { ComposeSend } from '#/components/Compose/ComposeSend.js';
import { PostBy } from '#/components/Compose/PostBy.js';
import { ReplyRestriction } from '#/components/Compose/ReplyRestriction.js';
import { SchedulePostEntryButton } from '#/components/Compose/SchedulePostEntryButton.js';
import { GifEntryButton } from '#/components/Gif/GifEntryButton.js';
import { PollButton } from '#/components/Poll/PollButton.js';
import {
    getCurrentPostGifLimits,
    getCurrentPostImageLimits,
    getCurrentPostVideoLimits,
} from '#/helpers/getCurrentPostImageLimits.js';
import { isTakeCompose } from '#/helpers/isTakeCompose.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeModalContext } from '#/modals/ComposeModal/context.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

type ComposeActionKey = 'platform' | 'restriction' | 'take-account' | `channel:${SocialSource}`;

function resolvePanelWidth(key: ComposeActionKey) {
    if (key === 'platform' || key === 'restriction' || key === 'take-account') return 320;
    return 350;
}

interface ComposeActionsProps {
    className?: string;
}

export function ComposeActions({ className }: ComposeActionsProps) {
    const isMedium = useIsMedium();
    const { variant, expanded = true } = useComposeModalContext();
    // Inline there is no title bar, so the send button stays in this row on every width.
    const inline = variant === 'inline';
    const { type, posts, lockThread, updateRestriction } = useComposeStateStore();
    const { scheduleTime, disableSchedule } = useComposeScheduleStateStore();
    const compositePost = useCompositePost();
    const canSwitchTakeAccount = useCanSwitchTakeAccount();
    const { availableSources, images, videos, poll, rpPayload, isAnonymous, restriction } = compositePost;

    // Desktop only: the pills share one popover so switching between them morphs instead of swapping.
    const rowRef = useRef<HTMLDivElement>(null);
    const [anchor, setAnchor] = useState<ComposeActionPopoverAnchor | null>(null);
    const closePopover = useCallback(() => setAnchor(null), []);
    const togglePopover = useCallback((key: ComposeActionKey, element: HTMLElement) => {
        setAnchor((prev) => (prev?.key === key ? null : { key, element, width: resolvePanelWidth(key) }));
    }, []);

    const hasError = useMemo(() => {
        return posts.some((x) => !!compact(values(x.postError)).length);
    }, [posts]);

    const maxImageCount = Math.min(
        getCurrentPostImageLimits(type, availableSources),
        getCurrentPostGifLimits(availableSources),
    );
    const maxVideoCount = getCurrentPostVideoLimits(availableSources);

    const mediaDisabled = videos.length >= maxVideoCount || !!poll || !!rpPayload || images.length >= maxImageCount;
    const showFarcasterChannel =
        availableSources.includes(Source.Farcaster) && (type === 'compose' || type === 'quote');
    // A Take always publishes as a plain public root post, so there is no club to pick.
    const showLensChannel =
        availableSources.includes(Source.Lens) && type === 'compose' && !isTakeCompose(compositePost);
    const showReplyScope = type !== 'reply' && !(type === 'quote' && availableSources.includes(Source.Farcaster));
    // Takes and Take replies publish to Lens only, with the default reply scope: no platform or reply
    // permission to pick. A Take picks its Lens account instead, when the user has one of their own.
    const isTakeKind = !!compositePost.composeKind;
    const showRestrictionAction = showReplyScope && !isAnonymous && !isTakeKind;
    const showFarcasterChannelAction = showFarcasterChannel && !isAnonymous;
    const showPlatformAction = !isTakeKind;
    const showTakeAccountAction = isTakeCompose(compositePost) && canSwitchTakeAccount;
    const showPills =
        showPlatformAction ||
        showTakeAccountAction ||
        showRestrictionAction ||
        showFarcasterChannelAction ||
        showLensChannel;

    const renderPanel = () => {
        switch (anchor?.key) {
            case 'platform':
                return showPlatformAction ? <PostBy /> : null;
            case 'take-account':
                return showTakeAccountAction ? <TakeAccountPanel onSelected={closePopover} /> : null;
            case 'restriction':
                return showRestrictionAction ? (
                    <ReplyRestriction restriction={restriction} setRestriction={updateRestriction} />
                ) : null;
            case `channel:${Source.Farcaster}`:
                return showFarcasterChannelAction ? (
                    <ChannelSearchPanel
                        source={Source.Farcaster}
                        onSelected={closePopover}
                        className="md:max-h-[192px]"
                    />
                ) : null;
            case `channel:${Source.Lens}`:
                return showLensChannel ? (
                    <ChannelSearchPanel source={Source.Lens} onSelected={closePopover} className="md:max-h-[192px]" />
                ) : null;
            default:
                return null;
        }
    };
    const panel = isMedium ? renderPanel() : null;

    // The open action can disappear underneath the popover (sources change, viewport shrinks, the
    // inline composer folds the pills away).
    useEffect(() => {
        if (anchor && (!panel || !expanded)) closePopover();
    }, [anchor, panel, expanded, closePopover]);

    const popover = isMedium ? (
        <ComposeActionPopover
            containerRef={rowRef}
            anchor={anchor}
            onClose={closePopover}
            placement={inline ? 'bottom' : 'top'}
        >
            {panel}
        </ComposeActionPopover>
    ) : null;

    return (
        <div className={cn('px-4 pb-4', className)}>
            {/* The row clips while it folds, so the popover sits beside it inside the positioned wrapper. */}
            <div ref={rowRef} className="relative">
                {showPills ? (
                    <div
                        className={cn(
                            'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
                            expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                        )}
                        inert={!expanded}
                    >
                        <div className="min-h-0 overflow-hidden">
                            <div
                                className={cn(
                                    'flex flex-wrap',
                                    inline ? 'mb-3 gap-x-4 gap-y-1 border-b border-line pb-2' : 'mb-2 gap-2',
                                )}
                            >
                                {showPlatformAction ? (
                                    <PlatformAction
                                        hasError={hasError}
                                        expanded={anchor?.key === 'platform'}
                                        onToggle={(element) => togglePopover('platform', element)}
                                    />
                                ) : null}
                                {showTakeAccountAction ? (
                                    <TakeAccountAction
                                        expanded={anchor?.key === 'take-account'}
                                        onToggle={(element) => togglePopover('take-account', element)}
                                    />
                                ) : null}
                                {showRestrictionAction ? (
                                    <ReplyRestrictionAction
                                        hasError={hasError}
                                        expanded={anchor?.key === 'restriction'}
                                        onToggle={(element) => togglePopover('restriction', element)}
                                    />
                                ) : null}

                                {showFarcasterChannelAction ? (
                                    <ChooseChannelAction
                                        source={Source.Farcaster}
                                        hasError={hasError}
                                        expanded={anchor?.key === `channel:${Source.Farcaster}`}
                                        onToggle={(element) => togglePopover(`channel:${Source.Farcaster}`, element)}
                                    />
                                ) : null}
                                {showLensChannel ? (
                                    <ChooseChannelAction
                                        source={Source.Lens}
                                        hasError={hasError}
                                        expanded={anchor?.key === `channel:${Source.Lens}`}
                                        onToggle={(element) => togglePopover(`channel:${Source.Lens}`, element)}
                                    />
                                ) : null}
                            </div>
                        </div>
                    </div>
                ) : null}
                {popover}
            </div>

            <div className="flex items-center justify-between">
                <div className="flex items-center gap-x-4">
                    <MediaAction />

                    {envs.external.NEXT_PUBLIC_COMPOSE_GIF === STATUS.Enabled ? (
                        <GifEntryButton disabled={mediaDisabled} />
                    ) : null}

                    <EmojiAction />

                    {type === 'compose' &&
                    envs.external.NEXT_PUBLIC_POLL === STATUS.Enabled &&
                    !isAnonymous &&
                    !lockThread ? (
                        <PollButton />
                    ) : null}

                    {!isAnonymous && !disableSchedule && !lockThread ? (
                        <SchedulePostEntryButton className="text-main" disabled={!!rpPayload} />
                    ) : null}

                    {!scheduleTime && !mediaDisabled && isMedium && !isAnonymous && !lockThread ? (
                        <RedPacketAction disabled={mediaDisabled} />
                    ) : null}
                </div>

                {isMedium || inline ? <ComposeSend /> : <AddThread />}
            </div>
        </div>
    );
}

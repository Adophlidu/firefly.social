import { Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { cn } from '@dimensiondev/utils/cn';
import { compact, values } from 'lodash-es';
import { useMemo } from 'react';

import { AddThread } from '#/components/Compose/ComposeActions/AddThread.js';
import { ChooseChannelAction } from '#/components/Compose/ComposeActions/ChannelAction.js';
import { EmojiAction } from '#/components/Compose/ComposeActions/EmojiAction.js';
import { MediaAction } from '#/components/Compose/ComposeActions/MediaAction.js';
import { PlatformAction } from '#/components/Compose/ComposeActions/PlatformAction.js';
import { RedPacketAction } from '#/components/Compose/ComposeActions/RedPacketAction.js';
import { ReplyRestrictionAction } from '#/components/Compose/ComposeActions/ReplyRestrictionAction.js';
import { TakeAccountAction, useCanSwitchTakeAccount } from '#/components/Compose/ComposeActions/TakeAccountAction.js';
import { ComposeSend } from '#/components/Compose/ComposeSend.js';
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

interface ComposeActionsProps {
    className?: string;
}

export function ComposeActions({ className }: ComposeActionsProps) {
    const isMedium = useIsMedium();
    const { variant, expanded = true } = useComposeModalContext();
    // Inline there is no title bar, so the send button stays in this row on every width.
    const inline = variant === 'inline';
    const { type, posts, lockThread } = useComposeStateStore();
    const { scheduleTime, disableSchedule } = useComposeScheduleStateStore();
    const compositePost = useCompositePost();
    const canSwitchTakeAccount = useCanSwitchTakeAccount();
    const { availableSources, images, videos, poll, rpPayload, isAnonymous } = compositePost;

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
    // permission to pick. They pick their Lens account instead, when there is more than one.
    const isTakeKind = !!compositePost.composeKind;
    const showRestrictionAction = showReplyScope && !isAnonymous && !isTakeKind;
    const showFarcasterChannelAction = showFarcasterChannel && !isAnonymous;
    const showPlatformAction = !isTakeKind;
    const showTakeAccountAction = isTakeKind && canSwitchTakeAccount;
    const showPills =
        showPlatformAction ||
        showTakeAccountAction ||
        showRestrictionAction ||
        showFarcasterChannelAction ||
        showLensChannel;

    return (
        <div className={cn('px-6 pb-4', className)}>
            {showPills ? (
                <div
                    className={cn(
                        'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
                        expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                    inert={!expanded}
                >
                    <div className="min-h-0 overflow-hidden">
                        <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 border-b border-line pb-2">
                            {showPlatformAction ? <PlatformAction hasError={hasError} /> : null}
                            {showTakeAccountAction ? <TakeAccountAction /> : null}
                            {showRestrictionAction ? <ReplyRestrictionAction hasError={hasError} /> : null}

                            {showFarcasterChannelAction ? (
                                <ChooseChannelAction source={Source.Farcaster} hasError={hasError} />
                            ) : null}
                            {showLensChannel ? <ChooseChannelAction source={Source.Lens} hasError={hasError} /> : null}
                        </div>
                    </div>
                </div>
            ) : null}

            <div className="flex items-center justify-between" data-compose-toolbar="">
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
                        <SchedulePostEntryButton disabled={!!rpPayload} />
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

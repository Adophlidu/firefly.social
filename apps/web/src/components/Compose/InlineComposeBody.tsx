'use client';

import GhostAnonymousIcon from '@dimensiondev/assets/ghost-anonymous.svg';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ComposeActions } from '#/components/Compose/ComposeActions/index.js';
import { ComposeContent } from '#/components/Compose/ComposeContent.js';
import { ComposeThreadContent } from '#/components/Compose/ComposeThreadContent.js';
import { useDropComposeFiles } from '#/components/Compose/hooks/useDropComposeFiles.js';
import { InlineComposeAvatar } from '#/components/Compose/InlineComposeAvatar.js';
import { SchedulePostEntryButton } from '#/components/Compose/SchedulePostEntryButton.js';
import { UploadDropArea } from '#/components/Compose/UploadDropArea.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeModalContext } from '#/modals/ComposeModal/context.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

/** Marks the action row: clicks on it never move focus to the editor. */
export const INLINE_COMPOSE_ACTIONS_ATTRIBUTE = 'data-inline-compose-actions';

const actionsMarker = { [INLINE_COMPOSE_ACTIONS_ATTRIBUTE]: '' };

/** The inline composer's editing view: the compose modal's editor and actions without its title bar. */
export const InlineComposeBody = memo(function InlineComposeBody() {
    const posts = useComposeStateStore.use.posts();
    const { scheduleTime, disableSchedule } = useComposeScheduleStateStore();
    const compositePost = useCompositePost();
    const [{ loading }, handleDropFiles] = useDropComposeFiles();
    const isThread = posts.length > 1;
    const type = useComposeStateStore.use.type();
    const { expanded = true } = useComposeModalContext();
    // Nothing typed or attached and not focused: a dense surface folds the action row away.
    const idle =
        !expanded &&
        !isThread &&
        !compositePost.chars.length &&
        !compositePost.images.length &&
        !compositePost.videos.length &&
        !compositePost.poll;
    const parentPost = type === 'reply' ? Object.values(compositePost.parentPost).find(Boolean) : undefined;

    return (
        <>
            {/* The replied-to post is on the page above, so only its author is named, aligned with the
                editor; it unfolds with the pills on focus. */}
            {parentPost ? (
                <div
                    className={cn(
                        'grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
                        expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                    )}
                    aria-hidden={!expanded}
                >
                    <div className="min-h-0 overflow-hidden">
                        <div className="pb-1 pl-[52px] text-medium text-secondary">
                            <Trans>
                                Replying to{' '}
                                <span className="text-link">@{getProfileDisplayHandle(parentPost.author)}</span> on{' '}
                                {resolveSourceName(parentPost.source)}
                            </Trans>
                        </div>
                    </div>
                </div>
            ) : null}
            <div className="flex gap-3" data-inline-compose-body="" data-idle={idle ? '' : undefined}>
                {/* A thread draws an avatar on every post of its own. */}
                {isThread ? null : (
                    <InlineComposeAvatar
                        fireflyLens={compositePost.useFireflyLensAccount}
                        lens={!!compositePost.composeKind}
                        source={parentPost?.source}
                    />
                )}
                <div className="min-w-0 flex-1">
                    <UploadDropArea
                        className="relative flex min-h-[var(--inline-compose-min-height,52px)] flex-col"
                        loading={loading}
                        onDropFiles={handleDropFiles}
                    >
                        {compositePost.isAnonymous ? (
                            <GhostAnonymousIcon
                                width={64}
                                height={64}
                                className="pointer-events-none absolute inset-0 m-auto text-illustration opacity-illustration"
                                aria-hidden
                            />
                        ) : null}
                        <div className="relative flex min-h-0 flex-1 flex-col pt-2">
                            {scheduleTime &&
                            !disableSchedule &&
                            envs.external.NEXT_PUBLIC_SCHEDULE_POST === STATUS.Enabled ? (
                                <SchedulePostEntryButton showText />
                            ) : null}
                            {isThread ? <ComposeThreadContent /> : <ComposeContent post={compositePost} />}
                        </div>
                    </UploadDropArea>
                    <div {...actionsMarker}>
                        <ComposeActions className="px-0 pb-0 pt-3" />
                    </div>
                </div>
            </div>
        </>
    );
});

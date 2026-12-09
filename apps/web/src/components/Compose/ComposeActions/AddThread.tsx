'use client';

import { MAX_POST_SIZE_PER_THREAD } from '@dimensiondev/envs/web';
import { AddCircleIcon } from '@dimensiondev/icons/AddCircleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { CountdownCircle } from '#/components/Compose/CountdownCircle.js';
import { useSetEditorContent } from '#/components/Compose/hooks/useSetEditorContent.js';
import { measureChars } from '#/helpers/chars.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { captureThreadClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export const AddThread = memo(function AddThread() {
    const post = useCompositePost();
    const { type, posts, addPostInThread, lockThread } = useComposeStateStore();

    const { usedLength, availableLength } = measureChars(post);

    const setEditorContent = useSetEditorContent();

    const hasThread = (post.images.length > 0 || usedLength) && type === 'compose' && !post.isAnonymous && !lockThread;

    return (
        <>
            {usedLength && post.availableSources.length ? (
                <div className="flex items-center gap-2.5 whitespace-nowrap text-medium text-main">
                    <CountdownCircle width={24} height={24} className="shrink-0" />
                    <span className={usedLength > availableLength ? 'text-danger' : ''}>
                        {usedLength} / {availableLength}
                    </span>
                </div>
            ) : null}

            {hasThread ? (
                <Tooltip
                    content={<Trans>Add</Trans>}
                    placement="top"
                    disabled={posts.length >= MAX_POST_SIZE_PER_THREAD}
                >
                    <ClickableButton
                        aria-label={t`Add`}
                        className="text-main"
                        disabled={posts.length >= MAX_POST_SIZE_PER_THREAD}
                        onClick={() => {
                            addPostInThread();
                            setEditorContent('');
                            captureThreadClickEvent();
                        }}
                    >
                        <AddCircleIcon width={24} height={24} className="text-highlight outline-none" />
                    </ClickableButton>
                </Tooltip>
            ) : null}
        </>
    );
});

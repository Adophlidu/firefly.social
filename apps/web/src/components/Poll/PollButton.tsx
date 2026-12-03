'use client';

import { SORTED_POLL_SOURCES } from '@dimensiondev/constants/computed';
import { PollIcon } from '@dimensiondev/icons/PollIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { resolveSourcesName } from '#/helpers/resolveSourceName.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export const PollButton = memo(function PollButton() {
    const { videos, images, poll, availableSources, rpPayload } = useCompositePost();
    const { createPoll } = useComposeStateStore();

    const invalidSources = availableSources.filter((x) => !SORTED_POLL_SOURCES.includes(x));
    const isPollSupported = availableSources.length > 0 && invalidSources.length === 0;
    const hasConflictContent = videos.length > 0 || images.length > 0 || !!poll || !!rpPayload;
    const disabled = !isPollSupported || hasConflictContent;

    // -m-1.5: the toolbar lays out 20px glyphs, so the md box must not add to the row.
    return (
        <IconButton
            icon={PollIcon}
            label={t`Poll`}
            size="md"
            tooltip={
                !isPollSupported && invalidSources.length > 0 ? (
                    <Trans>
                        Polls are only available on {resolveSourcesName(SORTED_POLL_SOURCES, undefined, true)}
                    </Trans>
                ) : undefined
            }
            tooltipProps={{ disabled: !isPollSupported ? false : hasConflictContent }}
            className={cn('-m-1.5 text-second', disabled ? 'cursor-not-allowed opacity-50' : '')}
            onClick={() => {
                if (disabled) return;
                createPoll();
            }}
        />
    );
});

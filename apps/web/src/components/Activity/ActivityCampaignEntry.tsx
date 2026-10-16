'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { PuzzleIcon } from '@dimensiondev/icons/PuzzleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';

interface ActivityCampaignEntryProps {
    /** Site-relative campaign iframe path resolved from the event's activity_iframe. */
    src: string;
}

/**
 * Campaign banner on a prediction event detail page: marks the market as part
 * of a Firefly campaign and opens the campaign content in a fullscreen iframe.
 */
export const ActivityCampaignEntry = memo(function ActivityCampaignEntry({ src }: ActivityCampaignEntryProps) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <ClickableButton
                className="mx-4 mb-4 flex items-center gap-2 rounded-2xl border border-line bg-bg p-3 text-left"
                onClick={() => {
                    setOpen(true);
                }}
            >
                <PuzzleIcon className="size-5 shrink-0 text-main" />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold leading-5 text-main">
                    <Trans>Campaign Event</Trans>
                </span>
                <ChevronRightIcon className="size-4 shrink-0 text-second" />
            </ClickableButton>
            {open ? <ActivityIframeModal src={src} onClose={() => setOpen(false)} /> : null}
        </>
    );
});

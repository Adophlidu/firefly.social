'use client';

import { GifIcon } from '@dimensiondev/icons/GifIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ComposeGifPicker } from '#/components/Gif/ComposeGifPicker.js';
import { captureGifClickEvent } from '#/providers/telemetry/captureClickEvent.js';

interface GifEntryButtonProps {
    disabled?: boolean;
}

export const GifEntryButton = memo(function GifEntryButton({ disabled = false }: GifEntryButtonProps) {
    // The picker is an overlay over the composer rather than a compose route, so
    // the post stays visible behind it and closing needs no navigation.
    const [open, setOpen] = useState(false);

    return (
        <>
            <Tooltip content={<Trans>GIF</Trans>} placement="top" disabled={disabled}>
                <ClickableButton
                    className="flex cursor-pointer gap-1 text-main focus:outline-none"
                    disabled={disabled}
                    onClick={() => {
                        setOpen(true);
                        captureGifClickEvent();
                    }}
                >
                    <GifIcon width={24} height={24} />
                </ClickableButton>
            </Tooltip>
            {/* Mounted only while open: nothing subscribes to the compose store between
                pickings, and every open starts on a fresh search and tab. */}
            {open ? <ComposeGifPicker open onClose={() => setOpen(false)} /> : null}
        </>
    );
});

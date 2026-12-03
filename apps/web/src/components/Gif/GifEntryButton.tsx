'use client';

import { GifIcon } from '@dimensiondev/icons/GifIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';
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
            {/* -m-1.5: the toolbar lays out 20px glyphs, so the md box must not add to the row. */}
            <IconButton
                icon={GifIcon}
                label={t`GIF`}
                size="md"
                className="-m-1.5 text-second"
                disabled={disabled}
                onClick={() => {
                    setOpen(true);
                    captureGifClickEvent();
                }}
            />
            {/* Mounted only while open: nothing subscribes to the compose store between
                pickings, and every open starts on a fresh search and tab. */}
            {open ? <ComposeGifPicker open onClose={() => setOpen(false)} /> : null}
        </>
    );
});

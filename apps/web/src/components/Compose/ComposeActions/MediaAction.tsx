'use client';

import { FileMimeType } from '@dimensiondev/enums';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { Popover } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { Media } from '#/components/Compose/Media.js';
import {
    getCurrentPostGifLimits,
    getCurrentPostImageLimits,
    getCurrentPostVideoLimits,
} from '#/helpers/getCurrentPostImageLimits.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export const MediaAction = memo(function MediaAction() {
    const isMedium = useIsMedium();
    const post = useCompositePost();
    const { type } = useComposeStateStore();
    const [open, setOpen] = useState(false);

    const { availableSources, images, videos, poll, rpPayload } = post;
    const maxGifCount = getCurrentPostGifLimits(availableSources);
    const maxImageCount = getCurrentPostImageLimits(type, availableSources);
    const maxVideoCount = getCurrentPostVideoLimits(availableSources);
    const mediaDisabled =
        !!rpPayload ||
        !!poll ||
        videos.length > maxVideoCount ||
        images.length >= maxImageCount ||
        images.filter((x) => x.file.type === FileMimeType.GIF).length >= maxGifCount;

    const tooltip = <Trans>Media</Trans>;
    const icon = (
        <ImageIcon
            className={cn('size-5 text-second', mediaDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer')}
        />
    );
    if (isMedium)
        return (
            <Popover as="div" className="relative">
                {({ close }) => (
                    <>
                        <Tooltip content={tooltip} placement="top" disabled={mediaDisabled}>
                            <Popover.Button className="flex cursor-pointer gap-1 rounded text-second focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight">
                                {icon}
                            </Popover.Button>
                        </Tooltip>

                        {!mediaDisabled ? <Media close={close} /> : null}
                    </>
                )}
            </Popover>
        );
    return (
        <>
            <Tooltip content={tooltip} placement="top" disabled={mediaDisabled}>
                <ClickableButton onClick={() => setOpen(true)}>{icon}</ClickableButton>
            </Tooltip>
            <BottomSheet open={open} onClose={() => setOpen(false)}>
                {!mediaDisabled ? <Media close={() => setOpen(false)} /> : null}
            </BottomSheet>
        </>
    );
});

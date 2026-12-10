'use client';

import { FileMimeType } from '@dimensiondev/enums';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Media } from '#/components/Compose/Media.js';
import {
    getCurrentPostGifLimits,
    getCurrentPostImageLimits,
    getCurrentPostVideoLimits,
} from '#/helpers/getCurrentPostImageLimits.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export const MediaAction = memo(function MediaAction() {
    const post = useCompositePost();
    const { type } = useComposeStateStore();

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

    return (
        <MoreActionMenu
            disabled={mediaDisabled}
            tooltip={<Trans>Media</Trans>}
            touchTarget="compact"
            button={
                <ImageIcon
                    className={cn(
                        'size-5 text-second',
                        mediaDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
                    )}
                />
            }
            buttonProps={{
                'aria-label': t`Media`,
                className:
                    'flex cursor-pointer gap-1 rounded text-second focus:outline-none focus-visible:ring-2 focus-visible:ring-highlight',
            }}
        >
            {({ close }) => (
                // The trigger is the first icon of the row: open towards the row, not past its start edge.
                <MenuGroup anchor="bottom start" className="w-[280px] p-0">
                    <Media close={close} />
                </MenuGroup>
            )}
        </MoreActionMenu>
    );
});

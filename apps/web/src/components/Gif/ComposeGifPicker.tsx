'use client';

import { Source } from '@dimensiondev/enums';
import { formatFileSize } from '@dimensiondev/utils/formatFileSize';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback } from 'react';

import { GiphyGifPicker } from '#/components/Gif/GiphyGifPicker.js';
import { KlipyGifPicker } from '#/components/Gif/KlipyGifPicker.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { getCurrentPostImageLimits } from '#/helpers/getCurrentPostImageLimits.js';
import { getPostGifSizeLimit } from '#/helpers/getPostLimitation.js';
import { createGifMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { PickedGif } from '#/types/gif.js';

interface ComposeGifPickerProps {
    open: boolean;
    onClose: () => void;
}

/**
 * Attaches a GIF to the post being composed. The provider depends on where the
 * post is going — Bluesky embeds are KLIPY urls, everything else uses GIPHY.
 */
export const ComposeGifPicker = memo(function ComposeGifPicker({ open, onClose }: ComposeGifPickerProps) {
    const { type, updateImages } = useComposeStateStore();
    const { availableSources } = useCompositePost();

    const maxImageCount = getCurrentPostImageLimits(type, availableSources);
    const maxGifSize = getPostGifSizeLimit(availableSources);

    /** Returns whether the GIF was attached, so the caller can skip recording a rejected pick. */
    const onSelected = useCallback(
        (gif: PickedGif) => {
            const gifSize = gif.images.original.size;
            if (gifSize && Number.parseFloat(gifSize) > maxGifSize) {
                enqueueErrorMessage(<Trans>Failed to upload. Gif size exceeds {formatFileSize(maxGifSize)}</Trans>);
                return false;
            }
            updateImages((images) => {
                if (images.length === maxImageCount) return images;
                return [...images, createGifMediaObject(gif)].slice(0, maxImageCount);
            });
            onClose();
            return true;
        },
        [maxImageCount, maxGifSize, onClose, updateImages],
    );

    if (availableSources.includes(Source.Bsky)) {
        return <KlipyGifPicker open={open} onClose={onClose} onSelected={onSelected} />;
    }

    return <GiphyGifPicker open={open} onClose={onClose} onSelected={onSelected} />;
});

'use client';

import { Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { formatFileSize } from '@dimensiondev/utils/formatFileSize';
import { Trans } from '@lingui/react/macro';
import { useCallback } from 'react';

import { KlipyGifSelector } from '#/components/Gif/KlipyGifSelector.js';
import { dynamic } from '#/esm/dynamic.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { getCurrentPostImageLimits } from '#/helpers/getCurrentPostImageLimits.js';
import { getPostGifSizeLimit } from '#/helpers/getPostLimitation.js';
import { createGifMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { PickedGif } from '#/types/gif.js';

const DynamicGiphyGifSelector = dynamic(
    () => import('#/components/Gif/GiphyGifSelector.js').then(async (mod) => mod.GiphyGifSelector),
    { ssr: false, loading: () => <Loading /> },
);

interface GifSelectorProps {
    onSelected: () => void;
}

export function GifSelector({ onSelected }: GifSelectorProps) {
    const { type, updateImages } = useComposeStateStore();
    const { availableSources } = useCompositePost();

    const maxImageCount = getCurrentPostImageLimits(type, availableSources);
    const maxGifSize = getPostGifSizeLimit(availableSources);

    const onGifSelected = useCallback(
        (gif: PickedGif) => {
            const gifSize = gif.images.original.size;
            if (gifSize && Number.parseFloat(gifSize) > maxGifSize) {
                enqueueErrorMessage(<Trans>Failed to upload. Gif size exceeds {formatFileSize(maxGifSize)}</Trans>);
                return;
            }
            updateImages((images) => {
                if (images.length === maxImageCount) return images;
                return [...images, createGifMediaObject(gif)].slice(0, maxImageCount);
            });
            onSelected();
        },
        [maxImageCount, maxGifSize, onSelected, updateImages],
    );

    if (availableSources.includes(Source.Bsky)) return <KlipyGifSelector onSelected={onGifSelected} />;
    return <DynamicGiphyGifSelector onSelected={onGifSelected} />;
}

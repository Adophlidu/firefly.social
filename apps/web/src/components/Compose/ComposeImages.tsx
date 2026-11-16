'use client';

import { IMAGE_KIT_ATTACHMENT } from '@dimensiondev/constants/static';
import { ImageCarousel } from '@dimensiondev/ui/ImageCarousel';
import { RemoveButton } from '@dimensiondev/ui/RemoveButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { first } from 'lodash-es';
import { type HTMLProps, memo, useCallback } from 'react';

import { SingleImage } from '#/components/Posts/SingleImage.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import { formatImageUrl } from '#/helpers/formatImageUrl.js';
import { resolveMediaObjectUrl } from '#/helpers/resolveMediaObjectUrl.js';
import { sanitizeDStorageUrl } from '#/helpers/sanitizeDStorageUrl.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';
import type { MediaObject } from '#/types/compose.js';

// Above this count the images scroll horizontally in one row, like X's composer
const MAX_GRID_IMAGES = 4;

const getClass = (size: number) => {
    if (size === 1) {
        return {
            aspect: 'aspect-w-16 aspect-h-10',
            row: 'grid-cols-1 grid-rows-1',
        };
    } else if (size === 2) {
        return {
            aspect: 'aspect-w-16 aspect-h-12',
            row: 'grid-cols-2 grid-rows-1',
        };
    } else if (size > 2) {
        return {
            aspect: 'aspect-w-16 aspect-h-12',
            row: 'grid-cols-2 grid-rows-2',
        };
    }
    return {
        aspect: '',
        row: '',
    };
};

interface ComposeImagesProps extends HTMLProps<HTMLDivElement> {
    images: MediaObject[];
    readonly?: boolean;
}

export const ComposeImages = memo(function ComposeImages({ images, readonly = false, ...rest }: ComposeImagesProps) {
    const { removeImage } = useComposeStateStore();
    const size = images.length;

    const handleRemoveImage = useCallback(
        async (image: MediaObject) => {
            if (image.isRpPayloadImage) {
                const confirmed = await openAndWaitForCloseConfirmModal({
                    title: <Trans>Remove</Trans>,
                    content: (
                        <span className="text-center text-medium leading-normal text-secondary">
                            <Trans>
                                Confirm to remove this Lucky drop? You can request a refund from your history after 24
                                hours.
                            </Trans>
                        </span>
                    ),
                    enableCancelButton: true,
                    enableConfirmButton: true,
                    enableCloseButton: false,
                    variant: 'normal',
                });
                if (!confirmed) return;
            }
            removeImage(image);
        },
        [removeImage],
    );

    if (size === 1) {
        const target = first(images);
        if (!target) return null;
        return (
            <div {...rest} className={cn('relative', rest.className)}>
                <SingleImage
                    className="cursor-pointer rounded-lg object-cover"
                    width={target.width || 1000}
                    height={target.height || 1000}
                    src={sanitizeDStorageUrl(resolveMediaObjectUrl(target))}
                    alt={target.file.name}
                    maxHeight={288}
                >
                    {!readonly ? (
                        <RemoveButton
                            className="absolute right-1 top-1 z-10"
                            onClick={() => handleRemoveImage(target)}
                        />
                    ) : null}
                </SingleImage>
            </div>
        );
    }

    if (size > MAX_GRID_IMAGES) {
        return (
            <ImageCarousel
                className={rest.className}
                images={images.map((image) => ({
                    id: image.id,
                    src: formatImageUrl(sanitizeDStorageUrl(resolveMediaObjectUrl(image)), IMAGE_KIT_ATTACHMENT),
                    alt: image.file.name,
                }))}
                onRemove={
                    readonly
                        ? undefined
                        : (item) => {
                              const image = images.find((x) => x.id === item.id);
                              if (image) handleRemoveImage(image);
                          }
                }
            />
        );
    }

    return (
        <div {...rest} className={cn('grid gap-2', getClass(size).row, rest.className)}>
            {images.map((image, index) => {
                const uri = sanitizeDStorageUrl(resolveMediaObjectUrl(image));
                return (
                    <div
                        key={image.id}
                        className={cn('relative flex items-center justify-center', getClass(size).aspect, {
                            'max-h-[288px]': size === 2 || size === 4,
                            'row-span-2 max-h-[288px]': size === 3 && index === 1,
                            'max-h-[138px]': size === 3 && index !== 1,
                        })}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            className="size-full shrink-0 cursor-pointer rounded-lg object-cover"
                            loading="lazy"
                            src={formatImageUrl(uri, IMAGE_KIT_ATTACHMENT)}
                            alt={formatImageUrl(uri, IMAGE_KIT_ATTACHMENT)}
                        />
                        {!readonly ? (
                            <RemoveButton
                                className="absolute right-1 top-1 z-10"
                                onClick={() => handleRemoveImage(image)}
                            />
                        ) : null}
                    </div>
                );
            })}
        </div>
    );
});

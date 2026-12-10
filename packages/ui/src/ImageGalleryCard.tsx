'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { createContext, memo, useContext } from 'react';

import type { ImageGalleryData, ImageGalleryItem } from '#/imageGalleryData.js';

export type { ImageGalleryData, ImageGalleryItem } from '#/imageGalleryData.js';
export { parseImageGalleryPayload } from '#/imageGalleryData.js';

/** Opens the gallery in the host's image viewer; returns `false` to fall back to the image's link. */
export type PreviewImageGallery = (images: ImageGalleryItem[], index: number) => boolean;

export const PreviewImageGalleryContext = createContext<PreviewImageGallery | undefined>(undefined);

export interface ImageGalleryCardProps {
    data: ImageGalleryData;
    className?: string;
}

/** Columns by count: one image runs wide, two share a line, more fill a grid. */
function gridColumns(count: number): string {
    if (count === 1) return 'grid-cols-1';
    if (count === 2 || count === 4) return 'grid-cols-2';
    return 'grid-cols-2 sm:grid-cols-3';
}

interface TileProps {
    images: ImageGalleryItem[];
    index: number;
}

const Tile = memo(function Tile({ images, index }: TileProps) {
    const image = images[index];
    const single = images.length === 1;
    const preview = useContext(PreviewImageGalleryContext);
    const resource = useResourceFallback([image.url]);
    if (resource.failed) return null;
    const href = image.source ?? image.url;

    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title={image.alt}
            onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                if (preview?.(images, index)) event.preventDefault();
            }}
            className="group flex min-w-0 flex-col gap-1.5 outline-none"
        >
            <span
                className={cn(
                    'bg-bg group-focus-visible:ring-highlight relative block w-full overflow-hidden rounded-xl group-focus-visible:ring-2',
                    single ? 'aspect-[16/10]' : 'aspect-square',
                    resource.loading ? 'animate-pulse' : undefined,
                )}
            >
                {/* Search results come from any host, not the Next image allowlist. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={resource.src}
                    alt={image.alt}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] group-focus-visible:scale-[1.03]"
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            </span>
            <span className="text-main truncate text-sm leading-5 group-hover:underline">{image.alt}</span>
        </a>
    );
});

export const ImageGalleryCard = memo(function ImageGalleryCard({ data, className }: ImageGalleryCardProps) {
    return (
        <div className={cn('my-4 flex w-full min-w-0 flex-col gap-2', className)}>
            {data.title ? <div className="text-main text-base font-semibold leading-6">{data.title}</div> : null}
            <div className={cn('grid gap-x-2 gap-y-3', gridColumns(data.images.length))}>
                {data.images.map((image, index) => (
                    <Tile key={image.url} images={data.images} index={index} />
                ))}
            </div>
        </div>
    );
});

'use client';

import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { type HTMLAttributes, memo, type ReactNode, useEffect, useRef } from 'react';

import { IconButton } from '#/IconButton.js';
import { EditMediaButton } from '#/image-crop/EditMediaButton.js';
import { RemoveButton } from '#/RemoveButton.js';
import { useScrollArrows } from '#/useScrollArrows.js';

export interface ImageCarouselItem {
    id: string;
    src: string;
    alt?: string;
    /** Shows the edit pill when `onEdit` is set. */
    editable?: boolean;
}

export interface ImageCarouselProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    images: ImageCarouselItem[];
    /** Shows a remove badge on each tile; omit for a read-only row. */
    onRemove?: (image: ImageCarouselItem) => void;
    onEdit?: (image: ImageCarouselItem) => void;
    /** Wraps each tile's image, e.g. in a link that opens a preview. */
    renderImage?: (img: ReactNode, image: ImageCarouselItem, index: number) => ReactNode;
    /** Overrides the tile size; defaults to the composer's 192×240. */
    tileClassName?: string;
}

const ARROW_CLASS_NAME =
    'absolute top-1/2 z-20 -translate-y-1/2 bg-black/60 text-white hover:bg-black/80 active:bg-black/80';

/** A single row of image tiles that scrolls horizontally, with arrows hidden at each edge (X-style composer). */
export const ImageCarousel = memo(function ImageCarousel({
    images,
    onRemove,
    onEdit,
    renderImage,
    tileClassName,
    className,
    ...props
}: ImageCarouselProps) {
    const { t } = useLingui();
    const scrollRef = useRef<HTMLDivElement>(null);
    const { hiddenLeft, hiddenRight, scrollBy, onScroll, refresh } = useScrollArrows(scrollRef);

    // The hook's ResizeObserver only sees the tiles present at mount
    useEffect(() => {
        refresh();
    }, [images.length, refresh]);

    return (
        <div {...props} className={cn('relative', className)}>
            <div ref={scrollRef} className="no-scrollbar flex gap-2 overflow-x-auto" onScroll={onScroll}>
                {images.map((image, index) => {
                    const img = (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            className="size-full rounded-lg object-cover"
                            loading="lazy"
                            src={image.src}
                            alt={image.alt ?? ''}
                        />
                    );
                    return (
                        <div key={image.id} className={cn('relative h-[240px] w-[192px] shrink-0', tileClassName)}>
                            {renderImage ? renderImage(img, image, index) : img}
                            {onEdit && image.editable ? (
                                <EditMediaButton className="absolute left-1 top-1 z-10" onClick={() => onEdit(image)} />
                            ) : null}
                            {onRemove ? (
                                <RemoveButton className="absolute right-1 top-1 z-10" onClick={() => onRemove(image)} />
                            ) : null}
                        </div>
                    );
                })}
            </div>
            {!hiddenLeft ? (
                <IconButton
                    icon={ChevronLeftIcon}
                    label={t`Scroll left`}
                    shape="circle"
                    className={cn(ARROW_CLASS_NAME, 'left-2')}
                    onClick={() => scrollBy('left')}
                />
            ) : null}
            {!hiddenRight ? (
                <IconButton
                    icon={ChevronRightIcon}
                    label={t`Scroll right`}
                    shape="circle"
                    className={cn(ARROW_CLASS_NAME, 'right-2')}
                    onClick={() => scrollBy('right')}
                />
            ) : null}
        </div>
    );
});

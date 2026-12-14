'use client';

import { getStandaloneCardImageUrl } from '@dimensiondev/renaiss/getStandaloneCardImageUrl';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

import { Image } from '#/esm/Image.js';

interface CardImageProps {
    src: string | null | undefined;
    alt: string;
    /** The caller sets the size / aspect ratio (e.g. `aspect-square`). */
    className?: string;
    /** Extra classes of the `<img>` itself, e.g. a `drop-shadow` filter for the cut-out. */
    imageClassName?: string;
    sizes?: string;
    priority?: boolean;
    fit?: 'contain' | 'cover';
    /**
     * Show the transparent cut-out of the slab (no stand, no black background) instead of the
     * render. Falls back to the render on the dark gradient when there is no cut-out or it fails.
     */
    standalone?: boolean;
}

/** A graded card image on the dark stand gradient; the gradient alone while `src` is missing or broken. */
export const CardImage = memo(function CardImage({
    src,
    alt,
    className,
    imageClassName,
    sizes = '(max-width: 768px) 50vw, 320px',
    priority = false,
    fit = 'contain',
    standalone = false,
}: CardImageProps) {
    const [failed, setFailed] = useState<readonly string[]>([]);
    const standaloneSrc = standalone ? getStandaloneCardImageUrl(src) : null;
    const cutout = !!standaloneSrc && !failed.includes(standaloneSrc);
    const imageSrc = cutout ? standaloneSrc : src;
    const visible = !!imageSrc && !failed.includes(imageSrc);

    return (
        <div
            className={cn(
                'relative',
                cutout ? null : 'overflow-hidden rounded-lg bg-[#14171A] bg-gradient-to-b from-[#2A2E33] to-[#0F1114]',
                className,
            )}
        >
            {visible ? (
                <Image
                    key={imageSrc}
                    src={imageSrc}
                    alt={alt}
                    fill
                    sizes={sizes}
                    priority={priority}
                    draggable={false}
                    className={cn(
                        fit === 'cover' ? 'object-cover' : 'object-contain',
                        // The slab fills about 82% of the cut-out's height; trim the transparent margin.
                        cutout ? 'scale-[1.2]' : null,
                        imageClassName,
                    )}
                    onError={() => setFailed((list) => (list.includes(imageSrc) ? list : [...list, imageSrc]))}
                />
            ) : null}
        </div>
    );
});

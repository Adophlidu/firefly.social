import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

import { CARDS_IMAGE_PLACEHOLDER_CLASS_NAME } from '#/components/Cards/cardsStyles.js';

interface Props {
    src: string | null | undefined;
    alt: string;
    /** The caller sets the size and the corner radius. */
    className?: string;
}

/** A graded-card render cropped to its slot (`object-cover`); the dark stand gradient while it is missing or broken. */
export const CardsCardImage = memo(function CardsCardImage({ src, alt, className }: Props) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const visible = !!src && failedSrc !== src;

    return (
        <div className={cn('relative shrink-0 overflow-hidden', CARDS_IMAGE_PLACEHOLDER_CLASS_NAME, className)}>
            {visible ? (
                <img
                    key={src}
                    src={src}
                    alt={alt}
                    loading="lazy"
                    draggable={false}
                    className="absolute inset-0 size-full object-cover"
                    onError={() => setFailedSrc(src)}
                />
            ) : null}
        </div>
    );
});

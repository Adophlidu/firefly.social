'use client';

import { getImageUrl, isAnimatedImageUrl, isVideoUrl } from '@dimensiondev/renaiss/isVideoUrl';
import { cn } from '@dimensiondev/utils/cn';
import { memo, useState } from 'react';

import { Image } from '#/esm/Image.js';

interface CardMediaVideoProps {
    src: string | null | undefined;
    /** A still image shown while the video loads, and instead of it when it fails or is missing. */
    poster?: string | null;
    className?: string;
    label?: string;
}

/**
 * Pack media (banner, gacha machine, rip animation): a muted looping video, or an image when the
 * URL is not a video. When the video fails to load or `src` is missing, the `poster` image is
 * shown instead; without one, the dark placeholder stays.
 */
export const CardMediaVideo = memo(function CardMediaVideo({ src, poster, className, label }: CardMediaVideoProps) {
    const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const loaded = !!src && loadedSrc === src;
    const showVideo = isVideoUrl(src) && failedSrc !== src;
    const posterImage = getImageUrl(poster);
    // Under the video (seen until its first frame fades in), or in its place when it cannot play.
    const image = showVideo ? posterImage : (getImageUrl(src) ?? posterImage);

    return (
        <div className={cn('relative overflow-hidden bg-[#14171A]', className)}>
            {image ? (
                <Image
                    src={image}
                    alt={label ?? ''}
                    fill
                    sizes="400px"
                    className="object-cover"
                    draggable={false}
                    unoptimized={isAnimatedImageUrl(image)}
                />
            ) : null}
            {showVideo ? (
                <video
                    key={src}
                    src={src}
                    aria-label={label}
                    className={cn(
                        'absolute inset-0 size-full object-cover transition-opacity duration-300',
                        loaded ? 'opacity-100' : 'opacity-0',
                    )}
                    muted
                    autoPlay
                    loop
                    playsInline
                    preload="metadata"
                    onLoadedData={() => setLoadedSrc(src)}
                    onError={() => setFailedSrc(src)}
                />
            ) : null}
        </div>
    );
});

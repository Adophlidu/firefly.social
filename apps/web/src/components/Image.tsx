'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import {
    FALLBACK_AVATAR_DARK,
    FALLBACK_AVATAR_LIGHT,
    FALLBACK_RECTANGLE_DARK,
    FALLBACK_RECTANGLE_LIGHT,
    FALLBACK_SQUARE_DARK,
    FALLBACK_SQUARE_LIGHT,
} from '@dimensiondev/ui/fallbackImages';
import { cn } from '@dimensiondev/utils/cn';
import type { ImageProps as NextImageProps } from 'next/image.js';
import { memo, type SyntheticEvent } from 'react';

import { Image as NextImage } from '#/esm/Image.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import type { LiteralOrString } from '#/types/utility.js';

const resolveFallbackImageUrl = (fallback: LiteralOrString<'avatar' | 'square' | 'rectangle'>, isDarkMode: boolean) => {
    if (fallback === 'avatar') {
        return isDarkMode ? FALLBACK_AVATAR_DARK : FALLBACK_AVATAR_LIGHT;
    }
    if (fallback === 'square') {
        return isDarkMode ? FALLBACK_SQUARE_DARK : FALLBACK_SQUARE_LIGHT;
    }
    if (fallback === 'rectangle') {
        return isDarkMode ? FALLBACK_RECTANGLE_DARK : FALLBACK_RECTANGLE_LIGHT;
    }
    return fallback as string;
};

export interface ImageProps extends NextImageProps {
    // Pass `false` to render nothing when the image fails to load instead of a placeholder.
    fallback?: LiteralOrString<'avatar' | 'square' | 'rectangle'> | null | false;
    fallbackClassName?: string;
    ref?: React.ForwardedRef<HTMLImageElement>;
}

export const Image = memo(function Image({ onError, onLoad, fallback, fallbackClassName, ref, ...props }: ImageProps) {
    const isDarkMode = useIsDarkMode();

    // Static imports (non-string src) are bundled assets — bypass the URL fallback chain.
    const isStatic = !!props.src && typeof props.src !== 'string';
    const srcUrl = typeof props.src === 'string' ? props.src : undefined;
    const fallbackUrl = fallback === false ? undefined : resolveFallbackImageUrl(fallback || 'rectangle', isDarkMode);

    const resource = useResourceFallback(isStatic ? [] : [srcUrl, fallbackUrl]);

    const isFailed = isStatic ? false : resource.failed || !props.src;
    if (isFailed && fallback === false) return null;

    const displaySrc = isStatic ? props.src : resource.src;
    if (!displaySrc) return null;

    return (
        // Since next/image requires the domain of the image to be configured in next.config,
        // But we can't predict the origin of all images.

        <NextImage
            unoptimized
            loading={props.priority ? 'eager' : 'lazy'}
            priority={false}
            {...props}
            src={displaySrc}
            onLoad={(e: SyntheticEvent<HTMLImageElement>) => {
                resource.onLoad();
                onLoad?.(e);
            }}
            onError={(e: SyntheticEvent<HTMLImageElement>) => {
                resource.onError();
                onError?.(e);
            }}
            className={cn(
                props.className,
                isFailed ? fallbackClassName : undefined,
                resource.loading ? 'animate-pulse bg-bg' : '',
            )}
            alt={props.alt || ''}
            ref={ref}
        />
    );
});

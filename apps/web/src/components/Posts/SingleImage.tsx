/* eslint-disable @next/next/no-img-element */
import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { computeSize } from '@dimensiondev/utils/computeSize';
import { optimizeCDNImageSize } from '@dimensiondev/utils/optimizeCDNImageSize';
import { type HTMLProps, memo } from 'react';

interface SingleImageProps extends HTMLProps<HTMLImageElement> {
    minWidth?: number;
    maxWidth?: number;
    minHeight?: number;
    maxHeight?: number;
    width: number;
    height: number;
    /** Real intrinsic dimensions from the source API, when available — skips client-side remeasurement so the box is sized correctly on first paint instead of shifting once the image loads. */
    knownWidth?: number;
    knownHeight?: number;
}

const MAX_MEASURED_SIZES = 500;
// Natural sizes seen on load, so a remount (e.g. scrolling back in a list) reserves the box up front.
const measuredSizes = new Map<string, { width: number; height: number }>();

function rememberSize(src: string, width: number, height: number) {
    if (!width || !height) return;
    measuredSizes.delete(src);
    measuredSizes.set(src, { width, height });
    if (measuredSizes.size <= MAX_MEASURED_SIZES) return;
    const oldest = measuredSizes.keys().next().value;
    if (oldest) measuredSizes.delete(oldest);
}

export const SingleImage = memo<SingleImageProps>(function SingleImage({
    src,
    width,
    height,
    knownWidth,
    knownHeight,
    minWidth = 50,
    maxWidth = 550,
    minHeight = 50,
    maxHeight = 450,
    children,
    ...props
}) {
    const optimizedSrc = src ? optimizeCDNImageSize(src, maxWidth, maxHeight) : undefined;
    // Try the optimized URL, then the raw src; skips flooding/known-bad hosts.
    const resource = useResourceFallback([optimizedSrc, src]);
    const finalSrc = resource.src;

    if (resource.failed) return null;

    const hasKnownSize = !!knownWidth && !!knownHeight && knownWidth > 0 && knownHeight > 0;
    const size = hasKnownSize
        ? { width: knownWidth, height: knownHeight }
        : finalSrc
          ? measuredSizes.get(finalSrc)
          : undefined;

    const image = (
        <img
            {...props}
            src={finalSrc}
            onLoad={(event) => {
                if (finalSrc) {
                    rememberSize(finalSrc, event.currentTarget.naturalWidth, event.currentTarget.naturalHeight);
                }
                props.onLoad?.(event);
                resource.onLoad();
            }}
            onError={(event) => {
                props.onError?.(event);
                resource.onError();
            }}
            className={cn(size ? 'size-full' : 'block h-auto w-auto max-w-full', props.className)}
            style={size ? props.style : { maxWidth, maxHeight, ...props.style }}
            alt={props.alt || ''}
        />
    );

    // Unknown size: let the image lay itself out at its natural ratio instead of
    // reserving a guessed box that jumps to the real ratio once it loads.
    if (!size) {
        return (
            <div className="relative w-fit max-w-full rounded-lg bg-bg">
                {children}
                {image}
            </div>
        );
    }

    const [renderWidth] = computeSize(size.width || width, size.height || height, {
        minWidth,
        minHeight,
        maxWidth,
        maxHeight,
    });

    return (
        <div
            className="relative max-w-full rounded-lg bg-bg"
            style={{
                aspectRatio: `${size.width}/${size.height}`,
                width: renderWidth,
            }}
        >
            {children}
            <div className="absolute inset-0">{image}</div>
        </div>
    );
});

'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { resolvePerpsMarketIconBackground, resolvePerpsMarketIconUrl } from '@dimensiondev/perps-core/utils';
import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo, useEffect, useRef } from 'react';

export interface PerpsCoinIconProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
    /** Raw Hyperliquid market name: `BTC`, `BTC-USDC`, or `xyz:TSLA` for a builder-deployed dex. */
    coin: string;
    /** Display name; its first letter is the placeholder when no icon loads. */
    name: string;
    /** Logo to try before the Hyperliquid icon, e.g. the backend's `coin_info.logo`. */
    logo?: string | null;
    size?: number;
}

/**
 * Round icon of a Hyperliquid perps market. Hyperliquid's coin SVGs are
 * transparent, so the coins that need one get the background perps-core assigns.
 */
export const PerpsCoinIcon = memo(function PerpsCoinIcon({
    coin,
    name,
    logo,
    size = 30,
    className,
    style,
    ...rest
}: PerpsCoinIconProps) {
    // Many markets have no icon, so a 404 here is routine: a screen of them must not
    // trip the host breaker and blank the icons that do exist.
    const resource = useResourceFallback([logo ?? undefined, resolvePerpsMarketIconUrl(coin)], {
        hostBreaker: false,
    });
    const imgRef = useRef<HTMLImageElement>(null);

    // If the image finished loading during SSR before hydration attached onLoad, settle immediately.
    useEffect(() => {
        const img = imgRef.current;
        if (!img || !resource.loading || !img.complete) return;
        if (img.naturalWidth > 0) resource.onLoad();
        else resource.onError();
    }, [resource]);

    return (
        <span
            {...rest}
            className={cn('relative shrink-0 rounded-full', className)}
            style={{ width: size, height: size, background: resolvePerpsMarketIconBackground(coin), ...style }}
        >
            {resource.src ? (
                // Coin icons come from Hyperliquid, which is not in the Next image allowlist.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    ref={imgRef}
                    src={resource.src}
                    alt=""
                    width={size}
                    height={size}
                    className={cn('size-full rounded-full object-cover', resource.loading ? 'opacity-0' : null)}
                    onError={resource.onError}
                    onLoad={resource.onLoad}
                />
            ) : null}
            {resource.loading ? (
                <span className="bg-main/15 absolute inset-0 animate-pulse rounded-full" />
            ) : resource.failed ? (
                <span
                    className={cn(
                        'bg-main text-primaryBottom absolute inset-0 flex items-center justify-center rounded-full font-semibold',
                        size < 30 ? 'text-sm' : 'text-xl',
                    )}
                >
                    {name.slice(0, 1).toUpperCase() || '?'}
                </span>
            ) : null}
        </span>
    );
});

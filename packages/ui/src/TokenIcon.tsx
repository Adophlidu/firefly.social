'use client';

import { useResourceFallback } from '@dimensiondev/hooks/useResourceFallback';
import { cn } from '@dimensiondev/utils/cn';
import { optimizeCDNImageSize } from '@dimensiondev/utils/optimizeCDNImageSize';
import { resolveTokenLogoURL } from '@dimensiondev/utils/resolveTokenLogoURL';
import { first } from 'lodash-es';
import { type HTMLProps, memo, useMemo } from 'react';

import { ChainIcon } from '#/ChainIcon.js';
import { getSquareChainIcon, SquareChainIcon } from '#/SquareChainIcon.js';
import { useDocumentDarkMode } from '#/useDocumentDarkMode.js';

export interface TokenIconProps extends HTMLProps<HTMLSpanElement> {
    chainId?: number;
    address?: string;
    name?: string;
    coingeckoChain?: string;
    /** icon url */
    icon?: string;
    /** badge icon url */
    badgeIcon?: string;
    size?: number;
    badgeSize?: number;
    disableBadge?: boolean;
    badgeClassName?: string;
}

export const TokenIcon = memo(function TokenIcon({
    chainId,
    coingeckoChain,
    address,
    icon,
    badgeIcon,
    name,
    size = 30,
    badgeSize = 12,
    disableBadge = false,
    className,
    badgeClassName,
    style,
    ...rest
}: TokenIconProps) {
    const isDarkMode = useDocumentDarkMode();
    const defaultBadgeSize = Math.max(24, Math.floor(size / 2));
    const chainSize = badgeSize || defaultBadgeSize;
    const badgeGlyphSize = badgeIcon ? chainSize : badgeSize;

    const tokenIcon = useMemo(() => {
        if (icon) return icon;
        if (chainId) return resolveTokenLogoURL(chainId, address ?? '0x0000000000000000000000000000000000000000');
        return icon;
    }, [icon, address, chainId]);

    const resolvedIcon = useMemo(() => {
        if (!tokenIcon) return undefined;
        return optimizeCDNImageSize(tokenIcon, size, size);
    }, [size, tokenIcon]);

    // Try the optimized icon, then the raw icon; fall back to the letter placeholder.
    const resource = useResourceFallback([resolvedIcon, tokenIcon]);

    return (
        // `block`, not the default `inline`: an inline span holding a block-level <img> (Tailwind preflight)
        // gives the absolute badge a zero-width containing block, and WebKit then squeezes the badge into a
        // narrow capsule on the icon's left edge (its <img> is `max-width: 100%`).
        <span
            className={cn('relative block shrink-0', className)}
            style={{ width: size, height: size, ...style }}
            {...rest}
        >
            {!resource.failed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                    className="rounded-full border bg-white object-cover"
                    alt=""
                    src={resource.src!}
                    width={size}
                    height={size}
                    style={{ width: size, height: size }}
                    onError={resource.onError}
                />
            ) : (
                <span
                    className={cn(
                        'bg-main text-primaryBottom flex items-center justify-center rounded-full border font-semibold',
                        size < 30 ? 'text-sm' : 'text-xl',
                    )}
                    style={{
                        width: size,
                        height: size,
                    }}
                >
                    {name ? first(name) : null}
                </span>
            )}
            {disableBadge ? null : !badgeIcon && getSquareChainIcon(chainId) ? (
                // Squircle tiles carry their own background, so they skip the white ring.
                <span className={cn('absolute -bottom-px', badgeClassName)} style={{ right: -badgeSize / 2 }}>
                    <SquareChainIcon chainId={chainId} isDark={isDarkMode} size={badgeSize} />
                </span>
            ) : badgeIcon || chainId || coingeckoChain ? (
                <span
                    className={cn(
                        'absolute -bottom-px box-content flex items-center justify-center overflow-hidden rounded-full bg-white p-px empty:hidden',
                        badgeClassName,
                    )}
                    // A fixed square content box (the padding ring adds on top) so the badge never takes its width
                    // from the containing block.
                    style={{
                        right: -badgeSize / 2,
                        width: badgeGlyphSize,
                        height: badgeGlyphSize,
                    }}
                >
                    {badgeIcon ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            className="rounded-full"
                            src={badgeIcon}
                            width={chainSize}
                            height={chainSize}
                            style={{ width: chainSize, height: chainSize }}
                            alt="chain"
                        />
                    ) : chainId || coingeckoChain ? (
                        <ChainIcon size={badgeSize} chainId={chainId} coingeckoChain={coingeckoChain} allowEmpty />
                    ) : null}
                </span>
            ) : null}
        </span>
    );
});

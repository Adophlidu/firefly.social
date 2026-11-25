'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { isTokenPositionVisible, readFireflyPosition } from '#/helpers/ltp1.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/**
 * `${value}` = balance × price at comment time. Unlike the perps/polymarket
 * pills (whole dollars), a visible token holding can be cents (`$0.05` — dust
 * below $0.01 renders nothing at all), so values under $1 keep two decimals.
 */
function formatUsdBadgeValue(value: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: value >= 1 ? 0 : 2,
    }).format(value);
}

export interface TokenPositionBadgeProps {
    post: Post;
    className?: string;
}

/**
 * Renders the author's token holding as two gray pills read from the post's
 * `firefly.position` side-channel attribute: `{amount} {SYMBOL}` and `${value}`
 * (the holding's dollar value at comment time; the symbol rides the payload,
 * the LTP-1 tags carry none). Renders nothing when the post carries no token
 * position snapshot or the value is dust (< $0.01).
 */
export const TokenPositionBadge = memo(function TokenPositionBadge({ post, className }: TokenPositionBadgeProps) {
    const position = readFireflyPosition(post.metadata.attributes);
    if (position?.kind !== 'token') return null;
    if (!isTokenPositionVisible(position.usdValue)) return null;

    return (
        <span className={cn('mb-1 mr-auto inline-flex max-w-full items-center gap-1', className)}>
            <span className="inline-flex h-6 min-w-0 items-center truncate rounded-lg bg-lightBg px-2 text-sm font-semibold text-main">
                {position.amount} {position.symbol}
            </span>
            <span className="inline-flex h-6 shrink-0 items-center rounded-lg bg-lightBg px-2 text-sm font-semibold text-main">
                {formatUsdBadgeValue(position.usdValue)}
            </span>
        </span>
    );
});

'use client';

import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { readFireflyPosition } from '#/helpers/ltp1.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/**
 * `$value` = position notional at comment time, formatted as a whole-dollar
 * en-US string (e.g. `$50,000`), mirroring `PositionBadge`'s formatter so all
 * three trading pills render dollars the same way.
 */
function formatUsdNoDecimals(value: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
    }).format(Math.round(value));
}

export interface PerpsPositionBadgeProps {
    post: Post;
    className?: string;
}

/**
 * Renders the author's perps position as three pills read from the post's
 * `firefly.position` side-channel attribute: a gray `{COIN}-USDC` market pill,
 * a green/red `{N}x Long|Short` pill, and a gray `${value}` pill (the position
 * notional at comment time). Returns null when the post carries no perps
 * position snapshot.
 */
export const PerpsPositionBadge = memo(function PerpsPositionBadge({ post, className }: PerpsPositionBadgeProps) {
    const position = readFireflyPosition(post.metadata.attributes);
    if (position?.kind !== 'perps') return null;

    const isLong = position.side === 'long';

    return (
        <span className={cn('mb-1 mr-auto inline-flex max-w-full items-center gap-1', className)}>
            <span className="inline-flex h-6 min-w-0 items-center truncate rounded-lg bg-lightBg px-2 text-sm font-semibold text-main">
                {position.coin}-USDC
            </span>
            <span
                className={cn(
                    'inline-flex h-6 shrink-0 items-center rounded-lg px-2 text-sm font-medium',
                    isLong ? 'bg-success/10 text-success' : 'bg-fail/10 text-fail',
                )}
            >
                {position.leverage}x {isLong ? <Trans>Long</Trans> : <Trans>Short</Trans>}
            </span>
            <span className="inline-flex h-6 shrink-0 items-center rounded-lg bg-lightBg px-2 text-sm font-semibold text-main">
                {formatUsdNoDecimals(position.usdValue)}
            </span>
        </span>
    );
});

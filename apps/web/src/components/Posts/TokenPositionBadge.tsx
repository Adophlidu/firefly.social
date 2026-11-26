'use client';

import { cn } from '@dimensiondev/utils/cn';
import { BigNumber } from 'bignumber.js';
import { memo } from 'react';

import { TakeTokenPositionPill } from '#/components/Takes/TakePositionPill.js';
import { isTokenPositionVisible, readFireflyPosition } from '#/helpers/takes/fireflyPosition.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export interface TokenPositionBadgeProps {
    post: Post;
    className?: string;
}

/**
 * Renders the author's token holding read from the post's `firefly.position`
 * side-channel attribute as the same pill the live Take badge shows: `$value`
 * from $1, else `{amount} {SYMBOL}` (the symbol rides the payload, the LTP-1
 * tags carry none). Renders nothing when the post carries no token position
 * snapshot or the value is dust.
 */
export const TokenPositionBadge = memo(function TokenPositionBadge({ post, className }: TokenPositionBadgeProps) {
    const position = readFireflyPosition(post.metadata.attributes);
    if (position?.kind !== 'token') return null;
    if (!isTokenPositionVisible(position.usdValue)) return null;

    return (
        <TakeTokenPositionPill
            holding={{
                // toFixed: a float like 1e-7 would otherwise reach the formatter in exponent notation.
                amount: new BigNumber(position.amount).toFixed(),
                symbol: position.symbol,
                usdValue: position.usdValue,
            }}
            className={cn('mb-1 mr-auto max-w-full', className)}
        />
    );
});

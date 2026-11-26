'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { TakePerpsPositionPill } from '#/components/Takes/TakePositionPill.js';
import { readFireflyPosition } from '#/helpers/takes/fireflyPosition.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export interface PerpsPositionBadgeProps {
    post: Post;
    className?: string;
}

/**
 * Renders the author's perps position read from the post's `firefly.position`
 * side-channel attribute as the same `{N}x Long|Short - $value` pill the live
 * Take badge shows (value = position notional at comment time). Returns null
 * when the post carries no perps position snapshot.
 */
export const PerpsPositionBadge = memo(function PerpsPositionBadge({ post, className }: PerpsPositionBadgeProps) {
    const position = readFireflyPosition(post.metadata.attributes);
    if (position?.kind !== 'perps') return null;

    return (
        <TakePerpsPositionPill
            position={{ side: position.side, leverage: position.leverage, value: position.usdValue }}
            className={cn('mb-1 mr-auto max-w-full', className)}
        />
    );
});

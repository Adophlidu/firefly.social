'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, useMemo } from 'react';

import { useTakeLiveBadge } from '#/components/Takes/hooks/useTakeLiveBadge.js';
import { TakePolymarketBadge } from '#/components/Takes/TakePolymarketBadge.js';
import { TakePerpsPositionPill, TakeTokenPositionPill } from '#/components/Takes/TakePositionPill.js';
import { TakeSnapshotPill } from '#/components/Takes/TakeSnapshotBadge.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { readTakeBadgeSnapshot, resolveTakeBadgeSource, resolveTakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { TakeLiveBadgeData } from '#/services/getTakeLiveBadge.js';

export interface TakeAuthorBadgeProps {
    /** The post whose author the badge describes: a Take, or a reply under one. */
    post: Post;
    /** The Take's context; for a reply, its parent Take's. */
    context: Ltp1Context;
    className?: string;
}

const LiveBadge = memo(function LiveBadge({ data, className }: { data: TakeLiveBadgeData; className?: string }) {
    switch (data.family) {
        case 'polymarket':
            return <TakePolymarketBadge positions={data.positions} className={className} />;
        case 'perps':
            return <TakePerpsPositionPill position={data.position} className={className} />;
        case 'token':
            return <TakeTokenPositionPill holding={data.holding} className={className} />;
    }
});

/**
 * The author's position badge on a Take cell (FW-8380), driven by the Take's
 * context and the post's author: the live position when it has loaded, else
 * the publish-time snapshot the post carries while the lookup is pending or
 * after it failed. Token swaps get none.
 */
export const TakeAuthorBadge = memo(function TakeAuthorBadge({ post, context, className }: TakeAuthorBadgeProps) {
    const target = useMemo(() => resolveTakeBadgeTarget(context), [context]);
    const live = useTakeLiveBadge(post, target);
    const family = target?.family;
    const snapshot = useMemo(() => (family ? readTakeBadgeSnapshot(post, family) : null), [post, family]);
    if (!target) return null;

    switch (resolveTakeBadgeSource(live, !!snapshot)) {
        case 'live':
            return live.status === 'loaded' && live.data ? <LiveBadge data={live.data} className={className} /> : null;
        case 'snapshot':
            // The snapshot pills are laid out for a cell body; in the header row they lose their own margins.
            return snapshot ? (
                <TakeSnapshotPill snapshot={snapshot} className={cn('mb-0 mr-0 shrink', className)} />
            ) : null;
        case 'none':
            return null;
    }
});

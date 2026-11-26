'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, useMemo } from 'react';

import {
    type TakePolymarketBadgeEvent,
    TakePolymarketSnapshotPill,
} from '#/components/Takes/TakePolymarketSnapshotPill.js';
import { TakePerpsPositionPill, TakeTokenPositionPill } from '#/components/Takes/TakePositionPill.js';
import { readTakeBadgeSnapshot, type TakeBadgeSnapshot, type TakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface TakeSnapshotPillProps {
    snapshot: TakeBadgeSnapshot;
    /** The Polymarket event the position is in; see `TakePolymarketSnapshotPill`. */
    event?: TakePolymarketBadgeEvent | null;
    className?: string;
}

/**
 * A position snapshot as its family's pill. Laid out for a cell body (its own
 * bottom margin, pushed to the start of the row); the header slot of
 * `TakeAuthorBadge` overrides those margins through `className`.
 */
export const TakeSnapshotPill = memo(function TakeSnapshotPill({ snapshot, event, className }: TakeSnapshotPillProps) {
    switch (snapshot.family) {
        case 'polymarket':
            return <TakePolymarketSnapshotPill position={snapshot.position} event={event} className={className} />;
        case 'perps':
            return (
                <TakePerpsPositionPill
                    position={snapshot.position}
                    className={cn('mb-1 mr-auto max-w-full', className)}
                />
            );
        case 'token':
            return (
                <TakeTokenPositionPill
                    holding={snapshot.holding}
                    className={cn('mb-1 mr-auto max-w-full', className)}
                />
            );
    }
});

export interface TakeSnapshotBadgeProps {
    post: Post;
    /** What the page the post is listed on is about; null when unknown (no badge). */
    target: TakeBadgeTarget | null;
    /** The Polymarket event the position is in; see `TakePolymarketSnapshotPill`. */
    event?: TakePolymarketBadgeEvent | null;
    className?: string;
}

/**
 * The publish-time position badge of a plain (non-Take) comment or reply, and
 * of a legacy `lpt1` comment: the snapshot the post carries about the target
 * (`readTakeBadgeSnapshot`), or nothing. Takes and the replies under them show
 * `TakeAuthorBadge` instead.
 */
export const TakeSnapshotBadge = memo(function TakeSnapshotBadge({
    post,
    target,
    event,
    className,
}: TakeSnapshotBadgeProps) {
    const snapshot = useMemo(() => (target ? readTakeBadgeSnapshot(post, target) : null), [post, target]);
    if (!snapshot) return null;
    return <TakeSnapshotPill snapshot={snapshot} event={event} className={className} />;
});

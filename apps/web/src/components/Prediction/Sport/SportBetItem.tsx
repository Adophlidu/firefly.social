'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { PredictionBookmarkButton } from '#/components/Prediction/PredictionBookmarkButton.js';
import { SportActivityCell } from '#/components/Prediction/Sport/SportActivityCell.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import type { BetsEventDataForUI } from '#/types/prediction.js';

interface SportBetItemProps {
    event: BetsEventDataForUI;
    platform: PredictionPlatform;
    className?: string;
    openLinkInNewTab?: boolean;
    onLinkClick?: () => void;
    prefetch?: boolean;
    hideBookmark?: boolean;
}

export const SportBetItem = memo(function SportBetItem({
    event,
    platform,
    className,
    openLinkInNewTab = true,
    onLinkClick,
    prefetch,
    hideBookmark = false,
}: SportBetItemProps) {
    const eventSlug = event.slug || event.id;
    const isMultiMarket = event.markets.length > 1;

    return (
        <Link
            className={cn(
                'flex flex-col gap-3 rounded-2xl border border-line bg-primaryBottom p-4 hover:bg-bg',
                className,
            )}
            href={RouteResolver.betsEventDetail(platform, eventSlug, { multiple: isMultiMarket })}
            prefetch={prefetch}
            target={openLinkInNewTab ? '_blank' : '_self'}
            onClick={onLinkClick}
        >
            <div className="flex items-start justify-between gap-2">
                <SportActivityCell event={event} />
                {platform === PredictionPlatform.Polymarket && !hideBookmark ? (
                    <PredictionBookmarkButton
                        eventId={event.id}
                        eventSlug={eventSlug}
                        bookmarked={event.has_bookmarked}
                        className="shrink-0"
                    />
                ) : null}
            </div>
        </Link>
    );
});

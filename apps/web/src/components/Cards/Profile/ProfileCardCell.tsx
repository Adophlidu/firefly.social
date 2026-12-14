'use client';

import type { CollectionCard } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';
import { CardHoverTooltip } from '#/components/Cards/shared/CardHoverTooltip.js';
import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { Link } from '#/components/Link.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

interface ProfileCardCellProps {
    card: CollectionCard;
    className?: string;
}

/** Compact cell of the profile Collections grid: the graded card image over a centered BBBV pill. */
export const ProfileCardCell = memo<ProfileCardCellProps>(function ProfileCardCell({ card, className }) {
    const label = card.name ?? card.tokenId;

    return (
        <CardHoverTooltip card={card}>
            <Link
                href={RouteResolver.card(card.tokenId)}
                aria-label={label}
                className={cn(
                    'group flex min-w-0 flex-col items-center gap-3 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-highlight',
                    className,
                )}
            >
                <CardImage
                    src={card.frontImageUrl}
                    alt={label}
                    fit="cover"
                    standalone
                    sizes="(min-width: 768px) 160px, (min-width: 640px) 33vw, 50vw"
                    className="aspect-[120/203] w-full transition-transform group-hover:scale-[1.02]"
                />
                <BbbvPill valueInCents={card.buybackBaseValueInUsd} />
            </Link>
        </CardHoverTooltip>
    );
});

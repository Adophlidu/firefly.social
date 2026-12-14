'use client';

import { splitCardName } from '@dimensiondev/renaiss/getCardDisplayName';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { memo, type ReactElement } from 'react';

import { BbbvPill } from '#/components/Cards/shared/BbbvPill.js';
import { CardImage } from '#/components/Cards/shared/CardImage.js';

export interface CardHoverTooltipCard {
    frontImageUrl?: string | null;
    setName?: string | null;
    name?: string | null;
    /** Cents. */
    buybackBaseValueInUsd?: string | null;
}

interface CardHoverTooltipProps {
    card: CardHoverTooltipCard;
    /** The trigger; it gets the tooltip on hover and on keyboard focus. */
    children: ReactElement;
    disabled?: boolean;
}

/** Large card preview (image, set, name, BBBV) on hover / focus; not shown on touch devices. */
export const CardHoverTooltip = memo(function CardHoverTooltip({ card, children, disabled }: CardHoverTooltipProps) {
    if (disabled) return children;
    const { series, title } = card.name
        ? splitCardName(card.name, card.setName)
        : { series: card.setName ?? null, title: null };

    return (
        <Tooltip
            alwaysVisible
            placement="auto"
            trigger="mouseenter focus"
            interactive={false}
            delay={[150, 0]}
            arrow={false}
            className="!max-w-[260px] !rounded-xl !bg-primaryBottom !text-main shadow-[0_8px_12px_rgba(0,0,0,0.08)] ring-1 ring-line"
            content={
                <span className="flex w-[224px] flex-col items-center gap-4 px-3 py-4">
                    <CardImage
                        src={card.frontImageUrl}
                        alt={card.name ?? ''}
                        sizes="200px"
                        fit="cover"
                        standalone
                        className="h-[338px] w-[200px] !rounded-[22px]"
                        imageClassName="drop-shadow-[5px_0_11.7px_rgba(0,0,0,0.55)]"
                    />
                    <span className="flex w-full flex-col items-center gap-1 text-center">
                        {series ? <span className="text-xs font-medium leading-4 text-third">{series}</span> : null}
                        {title ? <span className="text-sm font-semibold leading-5 text-main">{title}</span> : null}
                        <BbbvPill valueInCents={card.buybackBaseValueInUsd} className="mt-1" />
                    </span>
                </span>
            }
        >
            {children}
        </Tooltip>
    );
});

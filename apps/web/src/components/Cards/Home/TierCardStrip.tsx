'use client';

import { formatUsdCents } from '@dimensiondev/renaiss/formatUsdCents';
import type { CardPackTier } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { useQuery } from '@tanstack/react-query';
import { maxBy } from 'lodash-es';
import { memo } from 'react';

import { CardHoverTooltip } from '#/components/Cards/shared/CardHoverTooltip.js';
import { CardImage } from '#/components/Cards/shared/CardImage.js';
import { CARDS_BLOCK_BACKGROUND } from '#/components/Cards/shared/cardsSurfaces.js';
import { TierBadge } from '#/components/Cards/shared/TierBadge.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getCardPackContents } from '#/providers/firefly/cards/getCardPackContents.js';

const PREVIEW_LIMIT = 8;
const PLACEHOLDER_COUNT = 6;

interface TierCardStripProps {
    slug: string;
    /** The pack's tiers from the detail payload; `undefined` while it loads. */
    tiers: CardPackTier[] | undefined;
    /** Fetch the cards only once the pack card has been on screen. */
    enabled: boolean;
}

/** `$145 – $500+`; `null` when the backend has no range for the tier yet. */
function formatTierRange(tier: CardPackTier) {
    if (!tier.minBuybackBaseValueInUsd || !tier.maxBuybackBaseValueInUsd) return null;
    return `${formatUsdCents(tier.minBuybackBaseValueInUsd)} – ${formatUsdCents(tier.maxBuybackBaseValueInUsd)}+`;
}

const CARD_SIZE = 'h-[152px] w-24';

/**
 * The rarest tier of a pack: its chip, BBBV range and a fanned, scrollable row of its cards. The
 * placeholders show only while the tiers or cards load. A tier without cards (or whose cards failed
 * to load) drops the row; one with neither cards nor a range, or a pack without tiers, renders nothing.
 */
export const TierCardStrip = memo(function TierCardStrip({ slug, tiers, enabled }: TierCardStripProps) {
    const topTier = tiers?.length ? maxBy(tiers, (tier) => tier.tier) : undefined;

    const { data: cards = [], isPending } = useQuery({
        queryKey: [...CARDS_QUERY_KEYS.packContents(slug, topTier?.name), 'preview', PREVIEW_LIMIT],
        queryFn: () => getCardPackContents(slug, { tier: topTier?.name, limit: PREVIEW_LIMIT }),
        select: (data) => (data.cards?.length ? data.cards : (data.items ?? [])),
        enabled: enabled && !!topTier,
        staleTime: STALE_TIMES.MINUTE_5,
    });

    const range = topTier ? formatTierRange(topTier) : null;
    const isEmpty = (tiers && !topTier) || (!isPending && !cards.length);
    if (isEmpty && !range) return null;

    return (
        <div className="flex flex-col gap-3.5">
            <div className="flex min-h-[25px] flex-wrap items-center gap-x-2.5 gap-y-1">
                {topTier ? <TierBadge tier={topTier.name} className="!text-sm" /> : null}
                {range ? (
                    <span className="font-mono text-sm font-semibold tabular-nums leading-[19px] text-main">
                        {range}
                    </span>
                ) : null}
            </div>
            {isEmpty ? null : (
                // The cut-outs are scaled past their box to trim the transparent margin, which would
                // otherwise make the row scroll a few pixels vertically under the wheel.
                <div className="no-scrollbar -mx-1 overflow-x-auto overflow-y-hidden px-1 py-2">
                    <ul className="group/strip flex w-max items-start">
                        {cards.length
                            ? cards.map((card, index) => (
                                  <li
                                      key={card.tokenId ?? `${card.name}-${index}`}
                                      // The fan order comes from the inline z-index, which a plain class cannot
                                      // override: the hovered card needs `!important` to come to the front.
                                      className="relative mr-[-42px] shrink-0 transition duration-150 last:mr-0 focus-within:!z-20 focus-within:!opacity-100 hover:!z-20 hover:!opacity-100 group-hover/strip:opacity-60"
                                      style={{ zIndex: cards.length - index }}
                                  >
                                      <CardHoverTooltip card={{ ...card, setName: card.packName }}>
                                          <div className="transition-transform duration-150 hover:scale-105">
                                              <CardImage
                                                  src={card.frontImageUrl}
                                                  alt={card.name ?? ''}
                                                  sizes="96px"
                                                  fit="cover"
                                                  standalone
                                                  className={CARD_SIZE}
                                                  imageClassName="drop-shadow-[2px_0_5px_rgba(0,0,0,0.45)]"
                                              />
                                          </div>
                                      </CardHoverTooltip>
                                  </li>
                              ))
                            : Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => (
                                  // An opaque block-colored base under the (translucent in dark mode) fill, so
                                  // each placeholder covers the one it overlaps like the cards do.
                                  <li
                                      key={index}
                                      aria-hidden
                                      className={cn(
                                          CARD_SIZE,
                                          'relative mr-[-42px] shrink-0 rounded-[10px] last:mr-0',
                                          CARDS_BLOCK_BACKGROUND,
                                      )}
                                      style={{ zIndex: PLACEHOLDER_COUNT - index }}
                                  >
                                      <span className="absolute inset-0 rounded-[inherit] bg-lightBg ring-1 ring-inset ring-black/[.08] dark:ring-line" />
                                  </li>
                              ))}
                    </ul>
                </div>
            )}
        </div>
    );
});

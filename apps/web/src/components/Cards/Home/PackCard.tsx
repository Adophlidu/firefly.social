'use client';

import { useEverSeen } from '@dimensiondev/hooks/useEverSeen';
import { formatUsdCents, formatUsdCentsWhole, toBigNumberOrNull } from '@dimensiondev/renaiss/formatUsdCents';
import { formatUsdtBaseUnits } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { formatPackBuybackRate } from '@dimensiondev/renaiss/getPackBuybackRate';
import type { CardPack, CardPackTier } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { memo, type ReactNode } from 'react';

import { TierCardStrip } from '#/components/Cards/Home/TierCardStrip.js';
import { CARDS_BLOCK_BACKGROUND, CARDS_STAT_BACKGROUND } from '#/components/Cards/shared/cardsSurfaces.js';
import { PackCover } from '#/components/Cards/shared/PackCover.js';
import { PackStageTag } from '#/components/Cards/shared/PackStageTag.js';
import { PackTypeTag } from '#/components/Cards/shared/PackTypeTag.js';
import { Link } from '#/components/Link.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { STALE_TIMES } from '#/constants/query.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { getCardPack } from '#/providers/firefly/cards/getCardPack.js';
import { captureCardsEvent } from '#/providers/telemetry/captureCardsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

interface PackCardProps {
    pack: CardPack;
    /** Load the tier strip right away instead of waiting for the card to scroll into view. */
    eager?: boolean;
    className?: string;
}

/** Top prize (cents): the featured card FMV, else the highest tier's max BBBV, else `null` (D10). */
function getTopPrize(pack: CardPack, tiers: CardPackTier[] | undefined): string | null {
    if (toBigNumberOrNull(pack.featuredCardFmvInUsd)) return pack.featuredCardFmvInUsd;
    const values = (tiers ?? [])
        .map((tier) => toBigNumberOrNull(tier.maxBuybackBaseValueInUsd))
        .filter((value): value is BigNumber => !!value);
    return values.length ? BigNumber.max(...values).toFixed() : null;
}

function StatTile({ label, value }: { label: ReactNode; value: string }) {
    return (
        <div className={cn('flex min-w-0 flex-1 flex-col justify-center rounded-lg px-3 py-2', CARDS_STAT_BACKGROUND)}>
            <span className="truncate text-[11px] font-medium leading-[14px] text-third">{label}</span>
            <span className="truncate font-mono text-base font-semibold tabular-nums leading-6 text-main">{value}</span>
        </div>
    );
}

export const PackCard = memo(function PackCard({ pack, eager = false, className }: PackCardProps) {
    const { t } = useLingui();
    const [seen, ref] = useEverSeen<HTMLAnchorElement>({ rootMargin: '200px' });
    const enabled = eager || seen;

    // The list payload has no tiers or buyback config; the detail (shared with the pack page cache) has them.
    const { data: detail } = useQuery({
        queryKey: CARDS_QUERY_KEYS.pack(pack.slug),
        queryFn: () => getCardPack(pack.slug),
        enabled,
        staleTime: STALE_TIMES.MINUTE_5,
    });
    const tiers = detail?.cardPack.tiers;
    const topPrize = getTopPrize(pack, tiers);
    const price = formatUsdtBaseUnits(pack.priceInUsdt);
    const expectedValue = formatUsdCents(pack.expectedValueInUsd);

    return (
        <Link
            ref={ref}
            href={RouteResolver.cardPack(pack.slug)}
            aria-label={t`Open ${pack.name}, ${price} per pack`}
            className={cn(
                'flex w-[370px] max-w-[calc(100vw-32px)] shrink-0 snap-start flex-col gap-4 rounded-2xl p-4 outline-none ring-1 ring-transparent transition-shadow hover:ring-line focus-visible:ring-2 focus-visible:ring-main',
                CARDS_BLOCK_BACKGROUND,
                className,
            )}
            onClick={() => captureCardsEvent(EventId.CARDS_PACK_CLICK, { slug: pack.slug })}
        >
            <div className="flex items-center justify-between gap-2">
                <PackTypeTag packType={pack.packType} />
                <PackStageTag stage={pack.stage} />
            </div>

            <div className="flex items-start gap-4">
                <PackCover
                    pack={pack}
                    sizes="96px"
                    className="aspect-[96/112] w-24 shrink-0 self-stretch rounded-xl shadow-[0_8px_18px_rgba(0,0,0,0.55)]"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-[11px]">
                    <div className="flex flex-col gap-1">
                        <p className="truncate text-xl font-semibold leading-7 text-main">{pack.name}</p>
                        <div className="flex items-center gap-2">
                            <span className="whitespace-nowrap">
                                <span className="font-mono text-base font-semibold tabular-nums leading-6 text-main">
                                    {price}
                                </span>
                                <span className="text-xs font-medium leading-4 text-third">
                                    <Trans>/pack</Trans>
                                </span>
                            </span>
                            <span className="whitespace-nowrap rounded-full bg-black/[.04] px-2 py-0.5 text-[11px] font-medium leading-[14px] text-second ring-1 ring-black/25 dark:bg-white/[.04] dark:ring-white/25">
                                <Trans>EV {expectedValue}</Trans>
                            </span>
                        </div>
                    </div>
                    <div className="flex h-[56px] gap-2">
                        {topPrize ? (
                            <StatTile label={<Trans>Top prize</Trans>} value={formatUsdCentsWhole(topPrize)} />
                        ) : null}
                        <StatTile
                            label={<Trans>Instant buyback</Trans>}
                            value={formatPackBuybackRate(detail?.cardPack ?? {})}
                        />
                    </div>
                </div>
            </div>

            <TierCardStrip slug={pack.slug} tiers={tiers} enabled={enabled} />
        </Link>
    );
});

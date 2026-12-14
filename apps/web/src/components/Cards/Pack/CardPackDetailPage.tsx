'use client';

import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useMemo, useState } from 'react';

import { CardsDisclaimerGate } from '#/components/Cards/Gacha/CardsDisclaimerGate.js';
import { CardPackDetailSkeleton } from '#/components/Cards/Pack/CardPackDetailSkeleton.js';
import { PackContentsGrid } from '#/components/Cards/Pack/PackContentsGrid.js';
import { PackRipPanel } from '#/components/Cards/Pack/PackRipPanel.js';
import { ProvablyFairRow } from '#/components/Cards/Pack/ProvablyFairRow.js';
import { PullHistoryStrip } from '#/components/Cards/Pack/PullHistoryStrip.js';
import { sortTiersByRarity, TierTabs } from '#/components/Cards/Pack/TierTabs.js';
import { CardsErrorState } from '#/components/Cards/shared/CardsErrorState.js';
import { CardsPageHeader } from '#/components/Cards/shared/CardsPageHeader.js';
import { NotFound } from '#/components/NotFound.js';
import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { FetchError, FireflyApiDataError } from '#/constants/error.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getCardPack } from '#/providers/firefly/cards/getCardPack.js';

/** Firefly wraps Renaiss failures in 2697 and puts the upstream reason in `data.code`. */
const UPSTREAM_ERROR_CODE = 2697;

export function isCardPackNotFoundError(error: unknown) {
    if (error instanceof FireflyApiDataError) {
        return error.status === 404 || (error.code === UPSTREAM_ERROR_CODE && error.dataCode === 'CARD_PACK_NOT_FOUND');
    }
    return error instanceof FetchError && error.status === 404;
}

interface CardPackDetailPageProps {
    slug: string;
}

export const CardPackDetailPage = memo(function CardPackDetailPage({ slug }: CardPackDetailPageProps) {
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: CARDS_QUERY_KEYS.pack(slug),
        queryFn: () => getCardPack(slug),
        staleTime: STALE_TIMES.MINUTE_1,
        retry: (failureCount, error) => !isCardPackNotFoundError(error) && failureCount < 2,
    });
    const [selectedTier, setSelectedTier] = useState<string | null>(null);

    const pack = data?.cardPack;
    const tiers = useMemo(() => sortTiersByRarity(pack?.tiers ?? []), [pack?.tiers]);
    // Default to the rarest tier until the user picks one.
    const tier = selectedTier && tiers.some((x) => x.name === selectedTier) ? selectedTier : (tiers[0]?.name ?? null);

    if (error && isCardPackNotFoundError(error)) {
        return (
            <>
                <CardsPageHeader showBack />
                <NotFound text={<Trans>No card pack found.</Trans>} />
            </>
        );
    }

    return (
        <div className="min-h-dvh">
            <CardsDisclaimerGate slug={slug} />
            <CardsPageHeader showBack title={pack?.name} />
            {isLoading ? (
                <CardPackDetailSkeleton />
            ) : !pack ? (
                <CardsErrorState onRetry={() => refetch()} className="py-20" />
            ) : (
                <div className="flex flex-col gap-6 px-4 pb-6 md:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_372px] lg:items-start lg:gap-x-8 lg:gap-y-4 lg:pt-4">
                    {/* Primary action first on small screens. At lg the design runs Pull history and the
                        Provably fair row across the full width, then puts the panel on the right of the tier
                        tabs and the grid. The bottom margin keeps the panel's last rows (Pack info's Show less)
                        clear of the collapsed Firefly Wallets bar, fixed to the bottom-right corner at lg and
                        56px tall. */}
                    <PackRipPanel
                        pack={pack}
                        className="lg:sticky lg:top-[88px] lg:col-start-2 lg:row-start-3 lg:mb-14"
                    />
                    <PullHistoryStrip slug={slug} className="lg:col-span-2 lg:row-start-1" />
                    <ProvablyFairRow onChainPackId={pack.onChainPackId} className="lg:col-span-2 lg:row-start-2" />
                    <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-3">
                        <TierTabs tiers={tiers} selected={tier} onSelect={setSelectedTier} />
                        <div role="tabpanel">
                            <PackContentsGrid slug={slug} tier={tier} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
});

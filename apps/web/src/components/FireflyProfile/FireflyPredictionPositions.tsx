'use client';

import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { createIndicator, createPageable } from '@dimensiondev/utils/pageable';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { first } from 'lodash-es';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { ListInPage } from '#/components/ListInPage.js';
import { formatPolymarketNumber } from '#/components/Polymarket/formatPolymarketNumber.js';
import {
    getProfilePositionsQueryKey,
    getProfilePositionsQueryPrefix,
} from '#/components/Prediction/positionOperationSync.js';
import { usePolymarketPositionOperationSubscriber } from '#/components/Prediction/usePolymarketPositionOperationSubscriber.js';
import { Image } from '#/esm/Image.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useLocale } from '#/hooks/useLocale.js';
import { capturePolymarketProfilePositionsEventClick } from '#/providers/telemetry/capturePolymarketEvent.js';
import { getPredictionPositionList } from '#/services/getPredictionPositionList.js';
import type { PredictionPositionDataForUI, PredictionProfileDataForUI } from '#/types/prediction.js';

const PLATFORM = PredictionPlatform.Polymarket;

// Figma 1773:31324 uses the new palette, which has no Tailwind tokens yet.
const TEXT_SUCCESS = 'text-[#0CBB75]';
const TEXT_ERROR = 'text-[#FA4646]';
const TEXT_SECONDARY = 'text-[#3E454B] dark:text-second';
const TEXT_TERTIARY = 'text-[#868F97]';

function formatCents(price: number) {
    return removeTrailingZeros(formatPolymarketNumber(price * 100, { digits: 1, sign: false, symbol: '' })) + '¢';
}

/** `+$1.57(+81.82%)`: unrealized PnL and its return on cost. */
function formatPnl(position: PredictionPositionDataForUI) {
    const rate = removeTrailingZeros((Math.abs(position.pnl_rate) * 100).toFixed(2));
    const sign = position.pnl < 0 ? '-' : '+';
    return `${formatPolymarketNumber(position.pnl, { sign: true })}(${sign}${rate}%)`;
}

interface PositionCardProps {
    position: PredictionPositionDataForUI;
    predictionProfile: PredictionProfileDataForUI;
    fireflyAccountId: string;
}

const PositionCard = memo(function PositionCard({ position, predictionProfile, fireflyAccountId }: PositionCardProps) {
    const title = position.title ?? '';
    const eventSlug = first(position.event_slugs) || position.marketSlug;
    const isPositive = position.outcomeIndex === 0 || ['yes', 'up'].includes(position.vote_status.toLowerCase());
    const isLoss = position.pnl < 0;
    const cost = position.avg_price * position.shares;

    const content = (
        <>
            <div className="flex w-full items-center gap-2">
                <div className="size-11 shrink-0 overflow-hidden rounded-xl">
                    {position.image ? (
                        <Image width={44} height={44} className="size-full object-cover" src={position.image} alt="" />
                    ) : null}
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                    <p className={cn('truncate text-base font-medium leading-6', TEXT_SECONDARY)}>{title}</p>
                    <div className="flex items-center gap-1 text-sm leading-5">
                        <span
                            className={cn(
                                'shrink-0 rounded-[10px] px-2 py-0.5 text-xs font-medium leading-4',
                                isPositive
                                    ? cn('bg-[#0CBB75]/[.12]', TEXT_SUCCESS)
                                    : cn('bg-[#FA4646]/[.12]', TEXT_ERROR),
                            )}
                        >
                            {position.vote_status}
                        </span>
                        <Trans>
                            <span className={cn('font-mono font-semibold', TEXT_SECONDARY)}>
                                {formatPolymarketNumber(position.shares, { symbol: null })}
                            </span>{' '}
                            <span className={cn('font-medium', TEXT_TERTIARY)}>shares</span>
                        </Trans>
                    </div>
                </div>
            </div>
            <div className="flex w-full items-center gap-2 text-sm leading-5">
                <div className="flex min-w-[88px] shrink-0 flex-col whitespace-nowrap">
                    <span className={cn('flex gap-0.5 font-mono font-semibold', TEXT_SECONDARY)}>
                        <span>{formatCents(position.avg_price)}</span>
                        <span>→</span>
                        <span>{formatCents(position.cur_price)}</span>
                    </span>
                    <span className={cn('font-medium', TEXT_TERTIARY)}>
                        <Trans>Price</Trans>
                    </span>
                </div>
                <div className="flex min-w-[88px] shrink-0 flex-col whitespace-nowrap">
                    <span className={cn('font-mono font-semibold', TEXT_SECONDARY)}>
                        {formatPolymarketNumber(cost)}
                    </span>
                    <span className={cn('font-medium', TEXT_TERTIARY)}>
                        <Trans>Cost</Trans>
                    </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col items-end">
                    <span
                        className={cn('whitespace-nowrap font-mono font-semibold', isLoss ? TEXT_ERROR : TEXT_SUCCESS)}
                    >
                        {formatPnl(position)}
                    </span>
                    <span className={cn('truncate font-mono font-medium', TEXT_TERTIARY)}>
                        {formatPolymarketNumber(position.current_value)}
                    </span>
                </div>
            </div>
        </>
    );

    const className = 'flex flex-col gap-4 rounded-2xl bg-[#F6F8FA] p-3 dark:bg-bg';
    if (!eventSlug) return <div className={className}>{content}</div>;

    return (
        <Link
            href={RouteResolver.betsEventDetail(PLATFORM, eventSlug)}
            className={cn(className, 'hover:bg-[#EEF1F4] dark:hover:bg-lightBg')}
            onClick={() =>
                capturePolymarketProfilePositionsEventClick({
                    target_polymarket_name: predictionProfile.platform_name,
                    target_proxy_wallet_address: predictionProfile.proxy || predictionProfile.wallet,
                    target_wallet_address: predictionProfile.proxy ? predictionProfile.wallet : undefined,
                    is_firefly_user: true,
                    target_firefly_account_id: fireflyAccountId,
                    event_slug: eventSlug,
                    market_title: title,
                    outcome_name: position.vote_status,
                })
            }
        >
            {content}
        </Link>
    );
});

function renderPositionCard({ index, ...props }: PositionCardProps & { index: number }) {
    return (
        <div className={index ? 'pt-4' : undefined}>
            <PositionCard {...props} />
        </div>
    );
}

interface Props {
    address: string;
    predictionProfile: PredictionProfileDataForUI;
    fireflyAccountId: string;
}

/** Open (unsettled) Polymarket positions on the Firefly profile (Figma 1773:30704). */
export const FireflyPredictionPositions = memo<Props>(function FireflyPredictionPositions({
    address,
    predictionProfile,
    fireflyAccountId,
}) {
    const locale = useLocale();
    const proxyAddress = predictionProfile.proxy;

    // Sells from the wallet iframe update this list optimistically.
    usePolymarketPositionOperationSubscriber({
        enabled: true,
        proxyAddress,
        targets: [{ queryKey: getProfilePositionsQueryKey(address, 'current', PLATFORM), shape: 'infinite' }],
        fallbackRefetchKeyPrefix: getProfilePositionsQueryPrefix(address),
    });

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: getProfilePositionsQueryKey(address, 'current', PLATFORM),
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            try {
                // Resolved (redeemable) positions are settled, so they stay out of this list.
                return await getPredictionPositionList(PLATFORM, {
                    address: proxyAddress || address,
                    isProxyAddress: !!proxyAddress,
                    indicator,
                    positionType: 'current',
                    locale,
                });
            } catch {
                return createPageable([], indicator);
            }
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => data.pages.flatMap((x) => x.data).filter((x) => x.title),
    });

    if (!queryResult.data.length) {
        return <NoResultsFallback size="md" message={<Trans>No open positions</Trans>} />;
    }

    return (
        <div className="px-6 pb-4 pt-3">
            <ListInPage
                source={Source.Prediction}
                queryResult={queryResult}
                noResultsFallbackRequired={false}
                VirtualListProps={{
                    useWindowScroll: true,
                    listKey: `${ScrollListKey.Prediction}:firefly-profile-positions`,
                    computeItemKey: (index, position) => `${position.Id}-${index}`,
                    itemContent: (index, position) =>
                        renderPositionCard({ index, position, predictionProfile, fireflyAccountId }),
                    context: {
                        isScrollable: false,
                    },
                }}
            />
        </div>
    );
});

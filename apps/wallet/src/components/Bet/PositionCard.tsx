import betImageFallback from '@dimensiondev/assets/bet-image-fallback.svg?url';
import { useLongPress } from '@dimensiondev/hooks/useLongPress';
import { getPolymarketOutcomeIds } from '@dimensiondev/polymarket/outcomeIds';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { formatPercentRate } from '@dimensiondev/utils/formatPercentRate';
import { formatPriceToCents } from '@dimensiondev/utils/formatPriceToCents';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { BigNumber } from 'bignumber.js';
import { useMemo, useState } from 'react';

import { PositionClaimModal } from '#/components/Bet/PositionClaimModal.js';
import { PositionShareSheet } from '#/components/Bet/PositionShare.js';
import { PositionShareEntrance } from '#/components/Bet/PositionShareEntrance.js';
import { Button } from '#/components/Button.js';
import { Image } from '#/components/Image.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { getPositionShareImagePayload } from '#/helpers/polymarketShareImage.js';
import { usePolymarketShareIdentity } from '#/hooks/usePolymarketShareIdentity.js';
import { polymarketGammaEndpoint } from '#/providers/polymarket/gamma.js';
import type { PolymarketPosition } from '#/providers/types/Firefly.js';
import { getPolymarketAccountQueryOptions } from '#/queries/firefly/getPolymarketAccountQueryOptions.js';

export function PositionCard({ position, showAction = true }: { position: PolymarketPosition; showAction?: boolean }) {
    const navigate = useNavigate();
    const marketSlug = position.marketSlug;
    const eventSlug = position.event_slugs?.[0] ?? '';
    const { data: account } = useQuery(getPolymarketAccountQueryOptions());

    const [shareSheetOpen, setShareSheetOpen] = useState(false);
    const shareIdentity = usePolymarketShareIdentity(position.wallet || '');
    const sharePayload = getPositionShareImagePayload(position, shareIdentity);
    const longPressHandlers = useLongPress(() => {
        if (sharePayload) setShareSheetOpen(true);
    });

    // Fetch market data to get tokenIds for determining outcome index
    const { data: marketTokenIds, isLoading: isLoadingTokenIds } = useQuery({
        queryKey: ['polymarket-market-tokens', marketSlug, eventSlug, position.conditionId],
        queryFn: async () => {
            if (marketSlug) {
                const result = await polymarketGammaEndpoint.getMarketBySlug(marketSlug);
                const tokenIds = result.ok ? getPolymarketOutcomeIds(result.data) : [];
                if (tokenIds.length) return tokenIds;
            }
            if (eventSlug && position.conditionId) {
                const result = await polymarketGammaEndpoint.getEventBySlug(eventSlug);
                if (result.ok) {
                    const markets = result.data?.markets ?? [];
                    const matched = markets.find((m) => m?.conditionId === position.conditionId);
                    const tokenIds = getPolymarketOutcomeIds(matched);
                    if (tokenIds.length) return tokenIds;
                }
            }
            return [];
        },
        staleTime: 5 * 60 * 1000, // Cache for 5 minutes
        enabled: Boolean(marketSlug || (eventSlug && position.conditionId)),
    });

    // Determine outcome index by comparing tokenId with market's tokenIds
    // Index 0 = positive outcome (green), Index 1 = negative outcome (red)
    // Returns null when still loading to avoid color flash
    const outcomeIndex = useMemo(() => {
        if (isLoadingTokenIds) return null;
        if (marketTokenIds && marketTokenIds.length > 0 && position.tokenId) {
            const index = marketTokenIds.indexOf(position.tokenId);
            if (index !== -1) return index;
        }
        // Fallback: index 0 for first token
        return 0;
    }, [marketTokenIds, position.tokenId, isLoadingTokenIds]);

    const buildSearch = useMemo(() => {
        return (side?: string) => {
            const params: Record<string, string> = {
                outcome: String(outcomeIndex ?? 0),
            };
            if (side) params.side = side;
            if (eventSlug) params.eventSlug = eventSlug;
            if (position.conditionId) params.conditionId = position.conditionId;
            return params;
        };
    }, [eventSlug, outcomeIndex, position.conditionId]);

    const resolveMarketSlug = async () => {
        if (marketSlug) return marketSlug;
        if (!eventSlug || !position.conditionId) return '';
        const result = await polymarketGammaEndpoint.getEventBySlug(eventSlug);
        if (!result.ok) return '';
        const markets = result.data?.markets ?? [];
        const matched = markets.find((m) => m?.conditionId === position.conditionId);
        return matched?.slug ?? '';
    };

    const navigateToSell = async () => {
        let nextSlug = marketSlug;
        if (!nextSlug && eventSlug) nextSlug = await resolveMarketSlug();
        if (!nextSlug) {
            enqueueErrorMessage(<Trans>Unable to open this market.</Trans>);
            return;
        }
        navigate({ to: `/bet/event/${encodeURIComponent(nextSlug)}`, search: buildSearch('sell') });
    };

    const navigateToDetail = async () => {
        let nextSlug = marketSlug;
        if (!nextSlug && eventSlug) nextSlug = await resolveMarketSlug();
        if (!nextSlug) return;
        navigate({ to: `/bet/event/${encodeURIComponent(nextSlug)}`, search: buildSearch() });
    };

    return (
        <div
            className="ui-v2 group w-full space-y-4 rounded-2xl bg-ui-v2-surface-base p-3"
            {...(sharePayload ? longPressHandlers : null)}
        >
            {sharePayload ? (
                <PositionShareSheet payload={sharePayload} open={shareSheetOpen} onOpenChange={setShareSheetOpen} />
            ) : null}
            <button type="button" className="w-full text-left" onClick={() => navigateToDetail()}>
                <div className="flex w-full items-center gap-2">
                    <div className="size-11 shrink-0 overflow-hidden rounded-xl bg-ui-v2-surface-elevated">
                        <Image
                            width={44}
                            height={44}
                            src={position.image}
                            alt={position.title}
                            fallback={betImageFallback}
                            className="size-full object-cover"
                        />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex h-6 w-full items-center justify-start gap-1">
                            <div className="truncate text-base font-medium leading-6 text-ui-v2-text-secondary">
                                {position.title}
                            </div>
                            {sharePayload ? (
                                <PositionShareEntrance
                                    className="opacity-0 group-hover:opacity-100"
                                    onClick={() => setShareSheetOpen(true)}
                                />
                            ) : null}
                        </div>
                        <div className="flex items-center gap-1">
                            <Skeleton className="h-5 w-10" isLoading={outcomeIndex === null}>
                                <span
                                    className={cn(
                                        'rounded-[10px] px-2 py-0.5 text-xs font-medium leading-4',
                                        outcomeIndex === 0
                                            ? 'bg-ui-v2-text-success/10 text-ui-v2-text-success'
                                            : 'bg-ui-v2-text-danger/10 text-ui-v2-text-danger',
                                    )}
                                >
                                    {position.vote_status}
                                </span>
                            </Skeleton>
                            <span className="text-sm font-semibold leading-5 text-ui-v2-text-secondary">
                                {formatTokenItemAmount(position.shares, 2)}
                            </span>
                            <span className="text-sm font-medium leading-5 text-ui-v2-text-tertiary">
                                <Trans>shares</Trans>
                            </span>
                        </div>
                    </div>
                </div>
                <div className="mt-4 flex w-full items-center gap-2 text-sm leading-5">
                    <div className="flex w-[88px] flex-col">
                        <span className="truncate font-semibold text-ui-v2-text-secondary">
                            {position.avg_price > 0 ? formatPriceToCents(position.avg_price, 1) : '--'}
                        </span>
                        <span className="font-medium text-ui-v2-text-tertiary">
                            <Trans>Avg</Trans>
                        </span>
                    </div>
                    <div className="flex w-[88px] flex-col">
                        <span className="truncate font-semibold text-ui-v2-text-secondary">
                            {formatPriceToCents(position.cur_price, 1)}
                        </span>
                        <span className="font-medium text-ui-v2-text-tertiary">
                            <Trans>Current</Trans>
                        </span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col items-end">
                        <span
                            className={cn(
                                'truncate font-semibold',
                                position.pnl >= 0 ? 'text-ui-v2-text-success' : 'text-ui-v2-text-danger',
                            )}
                        >
                            {position.pnl >= 0 ? '+' : ''}
                            {formatTokenUSD(position.pnl, { integerWhenGte1: true, minDisplay: 0.01 })}(
                            {formatPercentRate(position.pnl_rate)})
                        </span>
                        <span className="truncate font-medium text-ui-v2-text-tertiary">
                            {formatTokenUSD(BigNumber(position.shares).times(position.cur_price).toString(), {
                                minDisplay: 0.01,
                            })}
                        </span>
                    </div>
                </div>
            </button>
            {showAction && position.isClaimable && position.isWin && account?.auto_redeem_enabled !== true ? (
                <PositionClaimModal position={position}>
                    <Button
                        size="lg"
                        className="h-11 w-full rounded-full text-sm font-medium hover:opacity-90"
                        type="button"
                        colorPattern="success"
                    >
                        <Trans>Claim winnings</Trans>
                    </Button>
                </PositionClaimModal>
            ) : showAction && !position.isClaimable && !position.is_closed ? (
                <Button
                    size="lg"
                    className="h-11 w-full rounded-full bg-ui-v2-action-primary text-sm font-medium text-ui-v2-text-on-brand hover:opacity-90"
                    colorPattern="purple"
                    type="button"
                    onClick={navigateToSell}
                >
                    <Trans>Sell</Trans>
                </Button>
            ) : null}
        </div>
    );
}

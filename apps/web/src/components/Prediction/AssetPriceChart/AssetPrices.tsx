import type { PredictionPlatform } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { TrendingDownIcon } from '@dimensiondev/icons/TrendingDownIcon';
import { TrendingUpIcon } from '@dimensiondev/icons/TrendingUpIcon';
import type { CryptoPrice, PredictionRecurrence } from '@dimensiondev/polymarket/types';
import { CountdownTimer } from '@dimensiondev/ui/CountdownTimer';
import { classNames } from '@dimensiondev/utils/classNames';
import { resolveResponseData } from '@dimensiondev/utils/resolveResponseData';
import { isZero, minus } from '@dimensiondev/web3/numbers';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';
import urlcat from 'urlcat';

import { GoLiveButton } from '#/components/Prediction/AssetPriceChart/GoLiveButton.js';
import type { PredictionCrypto } from '#/constants/bets.js';
import { STALE_TIMES } from '#/constants/query.js';
import { fetchJson } from '#/helpers/fetchJson.js';
import { resolveBinanceCrypto } from '#/providers/firefly/prediction/resolveCrypto.js';
import { resolveCryptoPriceVariant } from '#/providers/firefly/prediction/resolveCryptoPriceVariant.js';
import { formatCryptoPrice } from '#/providers/prediction/formatCryptoPrice.js';
import type { ResponseJson } from '#/types/utility.js';

interface AssetPricesProps {
    endDate: string;
    latestPrice: number | null;
    recurrence: PredictionRecurrence;
    seriesId: string;
    platform: PredictionPlatform;
    priceToBeat?: number;
    finalPrice?: number;
    startTime: string;
    crypto: PredictionCrypto;
    isActive: boolean;
    /** Multi-strike events have no single price-to-beat; show just the crypto symbol per Figma. */
    isMultiStrike?: boolean;
    /** Long-period events (weekly/monthly/yearly series) have no meaningful countdown; hide it. */
    isLongPeriod?: boolean;
}

export const AssetPrices = memo<AssetPricesProps>(function AssetPrices({
    endDate,
    recurrence,
    latestPrice,
    seriesId,
    platform,
    startTime,
    crypto,
    isActive,
    isMultiStrike,
    isLongPeriod,
    ...rest
}) {
    const { data } = useQuery({
        queryKey: [Source.Prediction, 'crypto-price', platform, crypto, startTime, endDate],
        staleTime: STALE_TIMES.MINUTE_5,
        // Ended multi-strike shows only the BTC label (no price row), so its open/close price is
        // never needed. Live multi-strike still needs the open price to compute the live change.
        enabled: (!isMultiStrike || isActive) && (!rest.priceToBeat || !rest.finalPrice), // skip if both prices are provided
        queryFn: async () => {
            const response = await fetchJson<ResponseJson<CryptoPrice>>(
                urlcat('/api/polymarket/crypto-price', {
                    symbol: resolveBinanceCrypto(crypto),
                    variant: resolveCryptoPriceVariant(recurrence),
                    eventStartTime: startTime,
                    endDate,
                }),
            );
            return resolveResponseData(response);
        },
    });

    const completed = !isActive;

    const finalPrice = rest.finalPrice ?? data?.closePrice ?? null;
    const priceToBeat = rest.priceToBeat ?? data?.openPrice ?? null;
    const currentPrice = completed ? finalPrice : latestPrice;
    const priceDiff = currentPrice !== null && priceToBeat ? minus(currentPrice, priceToBeat).toNumber() : null;
    const priceChanged = priceDiff !== null && !isZero(priceDiff);

    return (
        <div className="mb-3 flex items-end justify-between px-4">
            {isMultiStrike ? (
                <div className="flex flex-col gap-1">
                    <span className="text-base font-bold leading-none text-main">{resolveBinanceCrypto(crypto)}</span>
                    {!completed ? (
                        <div className="flex items-center gap-1 text-[10px] font-semibold leading-none">
                            <span className="text-second">
                                {currentPrice !== null ? formatCryptoPrice(crypto, currentPrice) : 'N/A'}
                            </span>
                            {priceChanged ? (
                                <span
                                    className={classNames(
                                        'flex items-center gap-0.5',
                                        priceDiff > 0 ? 'text-success' : 'text-danger',
                                    )}
                                >
                                    <PriceDiffIndicator crypto={crypto} priceDiff={priceDiff} />
                                </span>
                            ) : null}
                        </div>
                    ) : null}
                </div>
            ) : (
                <div className="flex gap-5">
                    <div className="flex flex-col gap-1">
                        <span className="text-[10px] font-bold text-second">
                            <Trans>Price to beat</Trans>
                        </span>
                        <span className="text-base font-black text-second">
                            {priceToBeat ? formatCryptoPrice(crypto, priceToBeat) : 'N/A'}
                        </span>
                    </div>
                    <div className="flex flex-col gap-1 border-l border-lightLineSecond pl-5">
                        <div
                            className={classNames(
                                'flex items-center gap-1',
                                priceChanged ? (priceDiff > 0 ? 'text-success' : 'text-danger') : '',
                            )}
                        >
                            <span
                                className={classNames('text-[10px] font-bold', completed ? 'text-main' : 'text-warn')}
                            >
                                {completed ? <Trans>Final price</Trans> : <Trans>Current price</Trans>}
                            </span>
                            {priceChanged ? (
                                <PriceDiffIndicator
                                    crypto={crypto}
                                    priceDiff={priceDiff}
                                    valueClassName="text-[10px] font-bold"
                                />
                            ) : null}
                        </div>
                        <span className={classNames('text-base font-black', completed ? 'text-main' : 'text-warn')}>
                            {currentPrice !== null ? formatCryptoPrice(crypto, currentPrice) : 'N/A'}
                        </span>
                    </div>
                </div>
            )}

            {completed ? (
                <GoLiveButton platform={platform} seriesId={seriesId} recurrence={recurrence} />
            ) : isLongPeriod ? null : (
                <CountdownTimer endTime={new Date(endDate).getTime()} />
            )}
        </div>
    );
});

interface PriceDiffIndicatorProps {
    crypto: PredictionCrypto;
    priceDiff: number;
    valueClassName?: string;
}

function PriceDiffIndicator({ crypto, priceDiff, valueClassName }: PriceDiffIndicatorProps) {
    const isUp = priceDiff > 0;
    return (
        <>
            {isUp ? <TrendingUpIcon width={12} height={12} /> : <TrendingDownIcon width={12} height={12} />}
            <span
                className={valueClassName}
            >{`${isUp ? '+' : '-'}${formatCryptoPrice(crypto, Math.abs(priceDiff))}`}</span>
        </>
    );
}

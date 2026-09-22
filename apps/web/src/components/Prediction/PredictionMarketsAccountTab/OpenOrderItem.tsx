'use client';

import type { PredictionPlatform } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatExpirationEtDate, resolveOpenOrderExpiresAt } from '@dimensiondev/utils/formatExpirationEt';
import { formatPriceToCents } from '@dimensiondev/utils/formatPriceToCents';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { multipliedBy, safe } from '@dimensiondev/web3/numbers';
import { formatTokenItemAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';
import { BigNumber } from 'bignumber.js';
import { memo } from 'react';
import urlcat from 'urlcat';

import { waitForAuthorization } from '#/helpers/waitForPrivyAuthorization.js';
import { useLocale } from '#/hooks/useLocale.js';
import { useOpenFireflyWallet } from '#/hooks/useOpenFireflyWallet.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import type { PredictionOpenOrder } from '#/types/prediction.js';

interface OpenOrderItemProps {
    platform: PredictionPlatform;
    order: PredictionOpenOrder;
}

export const OpenOrderItem = memo<OpenOrderItemProps>(function OpenOrderItem({ order }) {
    const locale = useLocale();
    const openFireflyWallet = useOpenFireflyWallet();
    const filled = safe(order.size_matched, 0).toString();
    const size = safe(order.original_size, 0).toString();
    const sharesText = `${formatTokenItemAmount(filled, 0)} / ${formatTokenItemAmount(size, 0, BigNumber.ROUND_CEIL)}`;
    const totalUsd = multipliedBy(safe(order.price, 0), safe(order.original_size, 0)).toNumber();
    const lowerSide = order.side.toLowerCase();
    const orderSide =
        lowerSide === 'buy' ? <Trans>Buy</Trans> : lowerSide === 'sell' ? <Trans>Sell</Trans> : order.side;

    // DAY_ET orders expire; GTC ('0') has no expiry. Expired-but-uncleaned orders
    // stay listed (matching the official site) but are dimmed and marked Expired.
    const expiresAt = resolveOpenOrderExpiresAt(order);
    const isExpired = expiresAt !== undefined && expiresAt * 1000 <= Date.now();
    // Named to match the wallet picker's placeholder so lingui msgids stay identical.
    const dayEtDateText = expiresAt === undefined || isExpired ? null : formatExpirationEtDate(expiresAt, locale);

    const [{ loading }, cancelOrder] = useAsyncFn(async () => {
        if (!useFireflyWalletStore.getState().isAuthorized) {
            // Cold start: wait for the wallet iframe boot; AUTHORIZED is a 1s/10s heartbeat,
            // so an authorized store implies the bridge listener is ready.
            await waitForAuthorization();
        }
        // Deep link into the wallet's Open orders tab; the wallet side auto-opens the
        // cancel confirmation for this order (see OpenOrders.tsx).
        openFireflyWallet({ path: urlcat('/bet/order/open', { orderId: order.id }) });
    }, [order.id, openFireflyWallet]);

    return (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-line p-3 md:flex-row">
            <div
                className={classNames('flex w-full min-w-0 flex-1 flex-col gap-1', {
                    'opacity-60': isExpired,
                })}
            >
                {order.title ? (
                    <span className="w-full truncate text-sm font-semibold text-main">{order.title}</span>
                ) : null}
                <div className="flex w-full items-center gap-1">
                    <div className="flex min-w-0 flex-1 flex-col">
                        <span
                            className={classNames(
                                'w-full truncate text-sm font-semibold',
                                order.outcome_index === 1 ? 'text-danger' : 'text-success',
                            )}
                        >
                            {order.outcome}
                        </span>
                        <span className="text-xs text-second">{orderSide}</span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                        <span className="w-full truncate text-sm font-semibold text-main">
                            {formatPriceToCents(order.price)}
                        </span>
                        <span className="text-xs text-second">
                            <Trans>Price</Trans>
                        </span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                        <span className="w-full truncate text-sm font-semibold text-main">{sharesText}</span>
                        <span className="text-xs text-second">
                            <Trans>Shares</Trans>
                        </span>
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col items-end md:items-start">
                        <span className="w-full truncate text-sm font-semibold text-main">
                            {formatTokenUSD(totalUsd)}
                        </span>
                        <span className="text-xs text-second">
                            <Trans>Total</Trans>
                        </span>
                    </div>
                </div>
                {expiresAt !== undefined ? (
                    <span className="text-left text-xs text-second">
                        {isExpired ? (
                            <Trans>Expired</Trans>
                        ) : (
                            dayEtDateText && <Trans>Expires {dayEtDateText} ET</Trans>
                        )}
                    </span>
                ) : null}
            </div>
            <ClickableButton
                className="h-8 w-full shrink-0 rounded-lg bg-bg px-4 text-xs font-semibold text-main md:w-auto md:min-w-20"
                loading={loading}
                onlyLoading
                onClick={cancelOrder}
            >
                <Trans>Cancel</Trans>
            </ClickableButton>
        </div>
    );
});

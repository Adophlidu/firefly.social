'use client';

import HypeliquidIcon from '@dimensiondev/assets/brands/hyperliquid.svg';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { PerpsCoinIcon } from '@dimensiondev/ui/PerpsCoinIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { Link } from '#/components/Link.js';
import { useOpenPerpsOrder } from '#/components/Perps/hooks/useOpenPerpsOrder.js';
import { toPerpsCoinDisplayName, toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { resolvePerpsActionLabel } from '#/components/Perps/perpsActionLabel.js';
import { resolvePerpsActivityOrderDirection } from '#/components/Perps/perpsDirectionPresentation.js';
import { TakeTradeAction, TakeTraderRow } from '#/components/Takes/TakeTraderRow.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import {
    resolvePerpsTradeAction,
    resolvePerpsTradeDirection,
    resolvePerpsTradeFromDirection,
    resolvePerpsTradeNotional,
} from '#/helpers/takes/take.js';

type PerpsTradeContext = Extract<Ltp1Context, { type: 'hyperliquid-perp-trade' }>;

/** A quoted Hyperliquid fill: trader row and "[Opened] $500.20 BTC 10x Long at $62,331". */
export const TakePerpsTradeCard = memo(function TakePerpsTradeCard({ context }: { context: PerpsTradeContext }) {
    const tradePath = toPerpsMarketPath(context.coin);
    const coinName = toPerpsCoinDisplayName(context.coin);
    const action = resolvePerpsTradeAction(context);
    // A reversal reads "Long → 10x Short" like the activity cell; `dir` names both sides.
    const fromSide = action === 'Flip' ? resolvePerpsTradeFromDirection(context.dir) : null;
    const direction = resolvePerpsTradeDirection(context.dir);
    const notionalValue = resolvePerpsTradeNotional(context.px, context.sz);

    // Same rule as the perps activity cell: follow the side the trader opened; a close
    // opens the order form on its default side.
    const openPerpsOrder = useOpenPerpsOrder();
    const [{ loading }, handleTrade] = useAsyncFn(
        () =>
            openPerpsOrder(
                context.coin,
                resolvePerpsActivityOrderDirection({
                    // A reversal follows the side it ended on, which `dir` carries.
                    action: action === 'Flip' ? '' : (action ?? ''),
                    dir: context.dir,
                    side: context.side,
                    pos_before: '0',
                    net_sz: '0',
                }),
            ),
        [openPerpsOrder, context.coin, context.dir, context.side, action],
    );

    const notional = notionalValue ? formatTokenUSD(notionalValue) : '';
    const price = `$${formatPrice(context.px)}`;
    const directionLabel = direction === 'long' ? t`Long` : direction === 'short' ? t`Short` : '';
    const fromDirection = fromSide === 'long' ? t`Long` : t`Short`;
    const position = [context.leverage ? `${context.leverage}x` : '', directionLabel].filter(Boolean).join(' ');
    const coin = (
        <Link
            href={tradePath}
            onClick={stopPropagation}
            className="mx-0.5 inline-flex h-6 items-center gap-1 rounded-lg bg-lightBg px-2 align-middle text-sm leading-[18px] text-lightMain hover:underline"
        >
            <PerpsCoinIcon coin={context.coin} name={coinName} size={18} />
            {coinName}
        </Link>
    );

    return (
        <div className="flex flex-col gap-1.5" data-testid="take-card-perps-trade">
            <TakeTraderRow
                wallet={context.user}
                creatorIdentities={context.creatorIdentities}
                time={context.time}
                platformIcon={<HypeliquidIcon className="text-third" width={15} height={15} />}
                action={
                    <TakeTradeAction onClick={handleTrade} loading={loading} testId="take-card-action">
                        <Trans>Trade</Trans>
                    </TakeTradeAction>
                }
            />
            <div className="text-medium leading-7 text-lightMain">
                {action ? (
                    <span className="me-1 inline-flex h-6 items-center whitespace-nowrap rounded-lg border border-main px-2 align-middle font-normal">
                        {resolvePerpsActionLabel(action)}
                    </span>
                ) : null}
                {fromSide ? (
                    <Trans>
                        {notional} {coin}{' '}
                        <span className={cn(fromSide === 'long' ? 'text-success' : 'text-fail')}>{fromDirection}</span>→
                        <span
                            className={cn({
                                'text-success': direction === 'long',
                                'text-fail': direction === 'short',
                            })}
                        >
                            {position}
                        </span>{' '}
                        at {price}
                    </Trans>
                ) : (
                    <Trans>
                        {notional} {coin}{' '}
                        <span
                            className={cn({
                                'text-success': direction === 'long',
                                'text-fail': direction === 'short',
                            })}
                        >
                            {position}
                        </span>{' '}
                        at {price}
                    </Trans>
                )}
            </div>
        </div>
    );
});

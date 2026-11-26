'use client';

import { memo, type ReactNode } from 'react';

import { TakePerpsMarketCard } from '#/components/Takes/TakePerpsMarketCard.js';
import { TakePerpsTradeCard } from '#/components/Takes/TakePerpsTradeCard.js';
import { TakePolymarketMarketCard, TakePolymarketTradeCard } from '#/components/Takes/TakePolymarketCards.js';
import { TakeSwapCard } from '#/components/Takes/TakeSwapCard.js';
import { TakeTokenCard } from '#/components/Takes/TakeTokenCard.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';

interface TakeQuotedCardProps {
    context: Ltp1Context;
    /**
     * Show the market / asset card. Detail pages pass false for Takes about
     * their own target; trade Takes ignore it and always keep their trade row.
     */
    showTargetCard?: boolean;
}

/** A trade row sits in the bordered quote box of the timeline cells. */
function TradeQuote({ children }: { children: ReactNode }) {
    return <div className="rounded-2xl border border-secondaryLine p-3">{children}</div>;
}

/** The quoted card under a Take's text, chosen by its LTP-1 context type. */
export const TakeQuotedCard = memo(function TakeQuotedCard({ context, showTargetCard = true }: TakeQuotedCardProps) {
    switch (context.type) {
        case 'polymarket-market':
            return showTargetCard ? <TakePolymarketMarketCard context={context} /> : null;
        case 'polymarket-trade':
            return (
                <TradeQuote>
                    <TakePolymarketTradeCard context={context} />
                </TradeQuote>
            );
        case 'hyperliquid-perp-market':
            return showTargetCard ? <TakePerpsMarketCard context={context} /> : null;
        case 'hyperliquid-perp-trade':
            return (
                <TradeQuote>
                    <TakePerpsTradeCard context={context} />
                </TradeQuote>
            );
        case 'token-swap':
            return (
                <TradeQuote>
                    <TakeSwapCard context={context} />
                </TradeQuote>
            );
        case 'onchain-asset':
            return showTargetCard ? <TakeTokenCard context={context} /> : null;
        default:
            return null;
    }
});

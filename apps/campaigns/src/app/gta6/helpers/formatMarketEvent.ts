import { parseJson } from '@dimensiondev/utils/parseJson';

/** The fields this page reads from `/v1/polymarket/event/detail`. */
export interface PolymarketEvent {
    title: string;
    volume: number | string;
    markets?: Array<{
        id: string;
        question: string;
        groupItemTitle?: string;
        /** JSON arrays, in the same order. */
        outcomes: string;
        outcomePrices: string;
        active: boolean;
        closed: boolean;
        umaResolutionStatus?: string;
    }>;
}

export interface Market {
    id: string;
    title: string;
    isResolved: boolean;
    isClosed: boolean;
    outcomes: Array<{ id: string; label: string; price: string }>;
}

export interface MarketEvent {
    title: string;
    volume: number;
    markets: Market[];
}

export function formatMarketEvent(event: PolymarketEvent): MarketEvent {
    return {
        title: event.title,
        volume: Number(event.volume),
        markets: (event.markets ?? [])
            .filter((market) => market.active)
            .map((market) => {
                const prices = parseJson<string[]>(market.outcomePrices);
                return {
                    id: market.id,
                    title: market.groupItemTitle || market.question,
                    isResolved: market.umaResolutionStatus === 'resolved',
                    isClosed: market.closed,
                    outcomes: (parseJson<string[]>(market.outcomes) ?? []).map((label, index) => ({
                        id: `${market.id}-${index}`,
                        label,
                        price: prices?.[index] ?? '0',
                    })),
                };
            }),
    };
}

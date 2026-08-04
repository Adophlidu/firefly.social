import type { PerpsIntent } from '@dimensiondev/iframe-bridge';

interface CreatePerpsOrderBookIntentOptions {
    coin: string;
    favorite: boolean;
    limitPrice: string;
    side: 'ask' | 'bid';
}

export function createPerpsOrderBookIntent({
    coin,
    favorite,
    limitPrice,
    side,
}: CreatePerpsOrderBookIntentOptions): PerpsIntent {
    return {
        kind: 'place-order',
        coin,
        direction: side === 'ask' ? 'buy' : 'sell',
        orderType: 'limit',
        limitPrice,
        requestId: crypto.randomUUID(),
        favorite,
    };
}

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createPerpsOrderBookIntent } from '@/components/Perps/orderBookIntent.js';

afterEach(() => vi.restoreAllMocks());

describe('Perpetuals order book intent', () => {
    it('creates a new request for every click, including repeated prices', () => {
        vi.spyOn(crypto, 'randomUUID')
            .mockReturnValueOnce('00000000-0000-4000-8000-000000000001')
            .mockReturnValueOnce('00000000-0000-4000-8000-000000000002');
        const options = {
            coin: 'BTC-USDC',
            favorite: false,
            limitPrice: '65123.5',
            side: 'ask' as const,
        };

        const first = createPerpsOrderBookIntent(options);
        const second = createPerpsOrderBookIntent(options);

        expect(first).toMatchObject({
            direction: 'buy',
            orderType: 'limit',
            limitPrice: '65123.5',
            requestId: '00000000-0000-4000-8000-000000000001',
        });
        expect(second).toMatchObject({
            direction: 'buy',
            orderType: 'limit',
            limitPrice: '65123.5',
            requestId: '00000000-0000-4000-8000-000000000002',
        });
    });

    it('maps bid clicks to sell intents', () => {
        vi.spyOn(crypto, 'randomUUID').mockReturnValue('00000000-0000-4000-8000-000000000001');

        expect(
            createPerpsOrderBookIntent({
                coin: 'BTC-USDC',
                favorite: true,
                limitPrice: '65120.0',
                side: 'bid',
            }),
        ).toMatchObject({ direction: 'sell', favorite: true });
    });
});

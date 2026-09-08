import { describe, expect, it } from 'vitest';

import { getPerpsNotificationMessage } from '#/components/Perps/getPerpsNotificationMessage.js';

const order = { key: '1:open', coin: 'xyz:XYZ100', side: 'B' as const, amount: '2', total: '2', averagePrice: '100' };

describe('perpetual lifecycle notification copy', () => {
    it.each([
        ['open', 'success', 'Limit order placed successfully'],
        ['canceled', 'success', 'Order canceled'],
        ['filled', 'success', 'Order Filled: Buy 2 XYZ100 @ $100'],
        ['partial', 'warning', 'Partially filled: 2/2 XYZ100'],
        ['reduceOnlyRejected', 'error', 'Order failed: The reduce-only order would increase the position.'],
        ['reduceOnlyCanceled', 'error', 'Order failed: The reduce-only order would increase the position.'],
    ] as const)('formats %s according to the lifecycle copy', (status, variant, message) => {
        expect(getPerpsNotificationMessage({ ...order, status })).toEqual({ variant, message });
    });
});

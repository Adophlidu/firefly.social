import { NotificationType, Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import {
    collapsePerpsNearLiqNotifications,
    resolvePerpsNearLiqMarket,
} from '#/helpers/collapsePerpsNearLiqNotifications.js';
import type { PerpsNotification } from '#/providers/types/Firefly.js';

function alert(id: string, timestamp: number, locationUrl?: string): PerpsNotification {
    return {
        source: Source.Firefly,
        type: NotificationType.PerpsNearLiq,
        data: { location_url: locationUrl },
        timestamp,
        notificationId: id,
    };
}

const ETH = 'https://staging.firefly.social/perpetuals/ETH?accountTab=positions';
const TSLA = 'https://staging.firefly.social/perpetuals/xyz:TSLA?accountTab=positions';

describe('resolvePerpsNearLiqMarket', () => {
    test('reads the market from the position link', () => {
        expect(resolvePerpsNearLiqMarket(ETH)).toBe('ETH');
        expect(resolvePerpsNearLiqMarket(TSLA)).toBe('xyz:TSLA');
        expect(resolvePerpsNearLiqMarket('/perpetuals/xyz%3ATSLA')).toBe('xyz:TSLA');
    });

    test('returns null when the link is missing or points elsewhere', () => {
        expect(resolvePerpsNearLiqMarket(undefined)).toBeNull();
        expect(resolvePerpsNearLiqMarket('')).toBeNull();
        expect(resolvePerpsNearLiqMarket('https://firefly.social/perpetuals')).toBeNull();
        expect(resolvePerpsNearLiqMarket('https://firefly.social/wallet/ETH')).toBeNull();
    });
});

describe('collapsePerpsNearLiqNotifications', () => {
    test('keeps only the latest alert of each market', () => {
        const result = collapsePerpsNearLiqNotifications([
            alert('eth-2', 200, ETH),
            alert('tsla-1', 150, TSLA),
            alert('eth-3', 300, ETH),
            alert('eth-1', 100, ETH),
        ]);
        expect(result.map((x) => x.notificationId)).toEqual(['tsla-1', 'eth-3']);
    });

    test('keeps alerts whose market cannot be read and other notification types', () => {
        const filled: PerpsNotification = { ...alert('filled', 50, ETH), type: NotificationType.PerpsFilled };
        const result = collapsePerpsNearLiqNotifications([
            alert('unknown-1', 10),
            alert('unknown-2', 20),
            filled,
            alert('eth-1', 100, ETH),
        ]);
        expect(result.map((x) => x.notificationId)).toEqual(['unknown-1', 'unknown-2', 'filled', 'eth-1']);
    });
});

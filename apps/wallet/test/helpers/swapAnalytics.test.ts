import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    captureWalletTelemetryEvent,
    captureWalletTelemetryEventAndWait,
    WalletTelemetryEventId,
} from '#/helpers/swap/swapAnalytics.js';

const mocks = vi.hoisted(() => ({
    request: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_NOTIFY: 'firefly_wallet_notify' },
    iframeBridgeProvider: { request: mocks.request },
}));

describe('wallet telemetry', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('dispatches ordinary events without making callers await navigation', () => {
        captureWalletTelemetryEvent(WalletTelemetryEventId.PERPS_ACCOUNT_OPEN_SUCCESS, {});

        expect(mocks.request).toHaveBeenCalledWith('firefly_wallet_notify', {
            type: 'wallet-telemetry',
            data: { event: WalletTelemetryEventId.PERPS_ACCOUNT_OPEN_SUCCESS },
        });
    });

    it('allows navigation entrances to wait until the iframe message is dispatched', () => {
        const dispatch = Promise.resolve();
        mocks.request.mockReturnValue(dispatch);

        const result = captureWalletTelemetryEventAndWait(WalletTelemetryEventId.PERPS_ADD_FUNDS_OPEN_SUCCESS, {
            firefly_wallet_address: '0x1234',
        });

        expect(result).toBe(dispatch);
        expect(mocks.request).toHaveBeenCalledWith('firefly_wallet_notify', {
            type: 'wallet-telemetry',
            data: {
                event: WalletTelemetryEventId.PERPS_ADD_FUNDS_OPEN_SUCCESS,
                firefly_wallet_address: '0x1234',
            },
        });
    });
});

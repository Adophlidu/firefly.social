import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
    capturePerpsActionClickAndWait,
    capturePerpsActionConfirmAndWait,
    createPerpsDepositTelemetryParameters,
    formatPerpsTelemetryToken,
} from '#/helpers/perpsTelemetry.js';
import { WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

const mocks = vi.hoisted(() => ({
    request: vi.fn(),
}));

vi.mock('@dimensiondev/iframe-bridge', () => ({
    IframeBridgeMethod: { FIREFLY_WALLET_NOTIFY: 'firefly_wallet_notify' },
    iframeBridgeProvider: { request: mocks.request },
}));

const actionEvents = [
    ['add-margin', WalletTelemetryEventId.PERPS_POSITION_MARGIN_CLICK],
    ['edit-tpsl', WalletTelemetryEventId.PERPS_POSITION_TPSL_CLICK],
    ['market-close', WalletTelemetryEventId.PERPS_POSITION_MARKET_CLOSE_CLICK],
    ['limit-close', WalletTelemetryEventId.PERPS_POSITION_LIMIT_CLOSE_CLICK],
    ['cancel-order', WalletTelemetryEventId.PERPS_ORDERS_CANCEL_CLICK],
    ['cancel-all', WalletTelemetryEventId.PERPS_ORDERS_CANCEL_ALL_CLICK],
    ['close-all', WalletTelemetryEventId.PERPS_POSITIONS_CLOSE_ALL_CLICK],
] as const;

const confirmEvents = [
    ['add-margin', WalletTelemetryEventId.PERPS_POSITION_MARGIN_CONFIRM],
    ['edit-tpsl', WalletTelemetryEventId.PERPS_POSITION_TPSL_CONFIRM],
    ['market-close', WalletTelemetryEventId.PERPS_POSITION_MARKET_CLOSE_CONFIRM],
    ['limit-close', WalletTelemetryEventId.PERPS_POSITION_LIMIT_CLOSE_CONFIRM],
    ['cancel-order', WalletTelemetryEventId.PERPS_ORDERS_CANCEL_CONFIRM],
    ['cancel-all', WalletTelemetryEventId.PERPS_ORDERS_CANCEL_ALL_CONFIRM],
    ['close-all', WalletTelemetryEventId.PERPS_POSITIONS_CLOSE_ALL_CONFIRM],
] as const;

describe('Perps telemetry parameters', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.request.mockResolvedValue(undefined);
    });

    it('formats standard and HIP-3 markets without losing the namespace', () => {
        expect(formatPerpsTelemetryToken('BTC', 40)).toBe('BTC-USDC-40x');
        expect(formatPerpsTelemetryToken('xyz:TSLA', 10)).toBe('xyz:TSLA-USDC-10x');
        expect(formatPerpsTelemetryToken('ETH-USDC')).toBe('ETH-USDC');
    });

    it('uses Arbitrum One as the perps deposit target chain', () => {
        const parameters = createPerpsDepositTelemetryParameters({
            depositToken: {
                address: '0x1234',
                symbol: 'USDC',
                name: 'USD Coin',
                decimals: 6,
                chainId: 1,
            },
            walletAddress: '0xabcd',
            tokenAmount: 10,
            amountUsd: 10,
        });

        expect(parameters).toMatchObject({
            chain_id: '1',
            target_chain_id: '42161',
            firefly_wallet_address: '0xabcd',
        });
    });

    it.each(actionEvents)('dispatches the %s click before navigation', async (kind, event) => {
        await capturePerpsActionClickAndWait({ kind } as never, '0x1234');

        expect(mocks.request).toHaveBeenCalledWith('firefly_wallet_notify', {
            type: 'wallet-telemetry',
            data: { event, firefly_wallet_address: '0x1234' },
        });
    });

    it.each(confirmEvents)('dispatches the %s confirmation before mutation', async (kind, event) => {
        await capturePerpsActionConfirmAndWait({ kind } as never, '0x1234', 12.5);

        expect(mocks.request).toHaveBeenCalledWith('firefly_wallet_notify', {
            type: 'wallet-telemetry',
            data: {
                event,
                firefly_wallet_address: '0x1234',
                ...(kind === 'add-margin' ? { amount_usd: 12.5 } : {}),
            },
        });
    });
});

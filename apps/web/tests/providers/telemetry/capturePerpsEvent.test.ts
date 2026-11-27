import { describe, expect, it } from 'vitest';

import {
    formatPerpsTelemetryToken,
    parsePerpsMarketSource,
    resolvePerpsActionClickEvent,
    resolvePerpsMarketSource,
} from '#/providers/telemetry/capturePerpsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

describe('Perps telemetry parameters', () => {
    it('formats standard and HIP-3 markets without losing the namespace', () => {
        expect(formatPerpsTelemetryToken('BTC', 40)).toBe('BTC-USDC-40x');
        expect(formatPerpsTelemetryToken('xyz:TSLA', 10)).toBe('xyz:TSLA-USDC-10x');
        expect(formatPerpsTelemetryToken('ETH-USDC')).toBe('ETH-USDC');
    });

    it('maps known market entry points', () => {
        expect(resolvePerpsMarketSource('activities:for-you')).toBe('for you');
        expect(resolvePerpsMarketSource('feed:following')).toBe('following');
        expect(resolvePerpsMarketSource('wallet-profile:0x123')).toBe('wallet profile');
        expect(parsePerpsMarketSource('perps detail')).toBe('perps detail');
        expect(parsePerpsMarketSource('firefly wallet')).toBe('firefly wallet');
        expect(parsePerpsMarketSource('unknown')).toBeUndefined();
    });

    it('keeps the Jira event contract complete', () => {
        expect(Object.values(EventId).filter((eventId) => eventId.startsWith('perps_'))).toEqual([
            'perps_click',
            'perps_account_open_success',
            'perps_market_open_success',
            'perps_chart_change',
            'perps_add_funds_open_success',
            'perps_add_funds_click',
            'perps_deposit_via_crypto_click',
            'perps_deposit_via_crypto_change_chain',
            'perps_deposit_via_crypto_change_token',
            'perps_withdraw_funds_open_success',
            'perps_withdraw_funds_click',
            'perps_positions_list_open_success',
            'perps_orders_list_open_success',
            'perps_trading_history_open_success',
            'perps_account_activities_open_success',
            'perps_position_margin_click',
            'perps_position_margin_confirm',
            'perps_position_TPSL_click',
            'perps_position_TPSL_confirm',
            'perps_position_market_close_click',
            'perps_position_market_close_confirm',
            'perps_position_limit_close_click',
            'perps_position_limit_close_confirm',
            'perps_orders_cancel_click',
            'perps_orders_cancel_confirm',
            'perps_orders_cancel_all_click',
            'perps_orders_cancel_all_confirm',
            'perps_positions_close_all_click',
            'perps_positions_close_all_confirm',
            'perps_market_buy_open_success',
            'perps_market_buy_click',
            'perps_market_sell_open_success',
            'perps_market_sell_click',
            'perps_order_type_change_click',
            'perps_order_amount_input',
            'perps_deposit_gate_view',
            'perps_deposit_gate_click',
            'perps_deposit_gate_success',
            'perps_order_success',
            'perps_first_price',
            'perps_account_mode_resolved',
        ]);
    });

    it.each([
        ['add-margin', EventId.PERPS_POSITION_MARGIN_CLICK],
        ['edit-tpsl', EventId.PERPS_POSITION_TPSL_CLICK],
        ['market-close', EventId.PERPS_POSITION_MARKET_CLOSE_CLICK],
        ['limit-close', EventId.PERPS_POSITION_LIMIT_CLOSE_CLICK],
        ['cancel-order', EventId.PERPS_ORDERS_CANCEL_CLICK],
        ['cancel-all', EventId.PERPS_ORDERS_CANCEL_ALL_CLICK],
        ['close-all', EventId.PERPS_POSITIONS_CLOSE_ALL_CLICK],
    ] as const)('maps the %s wallet intent to its click event', (kind, eventId) => {
        const intent = { kind } as Parameters<typeof resolvePerpsActionClickEvent>[0];
        expect(resolvePerpsActionClickEvent(intent)).toBe(eventId);
    });
});

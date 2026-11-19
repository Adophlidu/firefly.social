import type { PerpsIntent } from '@dimensiondev/iframe-bridge';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId, type Events } from '#/providers/types/Telemetry.js';

export type PerpsMarketSource = NonNullable<Events[EventId.PERPS_MARKET_OPEN_SUCCESS]['parameters']['source']>;

type PerpsWebEventId =
    | EventId.PERPS_CLICK
    | EventId.PERPS_ACCOUNT_OPEN_SUCCESS
    | EventId.PERPS_ADD_FUNDS_OPEN_SUCCESS
    | EventId.PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS
    | EventId.PERPS_MARKET_OPEN_SUCCESS
    | EventId.PERPS_CHART_CHANGE
    | EventId.PERPS_FIRST_PRICE
    | EventId.PERPS_POSITIONS_LIST_OPEN_SUCCESS
    | EventId.PERPS_ORDERS_LIST_OPEN_SUCCESS
    | EventId.PERPS_TRADING_HISTORY_OPEN_SUCCESS
    | EventId.PERPS_POSITION_MARGIN_CLICK
    | EventId.PERPS_POSITION_TPSL_CLICK
    | EventId.PERPS_POSITION_MARKET_CLOSE_CLICK
    | EventId.PERPS_POSITION_LIMIT_CLOSE_CLICK
    | EventId.PERPS_ORDERS_CANCEL_CLICK
    | EventId.PERPS_ORDERS_CANCEL_ALL_CLICK
    | EventId.PERPS_POSITIONS_CLOSE_ALL_CLICK;

type PerpsActionIntent = Extract<
    PerpsIntent,
    {
        kind: 'add-margin' | 'edit-tpsl' | 'market-close' | 'limit-close' | 'cancel-order' | 'cancel-all' | 'close-all';
    }
>;

export function capturePerpsEvent<E extends PerpsWebEventId>(eventId: E, parameters: Events[E]['parameters']) {
    return TelemetryProvider.captureEventInSafe(eventId, parameters);
}

export function formatPerpsTelemetryToken(coin: string, maxLeverage?: number) {
    const market = coin.endsWith('-USDC') ? coin : `${coin}-USDC`;
    return maxLeverage ? `${market}-${maxLeverage}x` : market;
}

export function resolvePerpsMarketSource(listKey?: string): PerpsMarketSource | undefined {
    if (listKey?.includes(':for-you')) return 'for you';
    if (listKey?.includes(':following')) return 'following';
    if (listKey?.toLowerCase().includes('profile')) return 'wallet profile';
    return undefined;
}

export function parsePerpsMarketSource(value: string | null): PerpsMarketSource | undefined {
    switch (value) {
        case 'for you':
        case 'following':
        case 'perps detail':
        case 'wallet profile':
        case 'firefly wallet':
            return value;
        default:
            return undefined;
    }
}

export function resolvePerpsActionClickEvent(intent: PerpsActionIntent): PerpsWebEventId {
    switch (intent.kind) {
        case 'add-margin':
            return EventId.PERPS_POSITION_MARGIN_CLICK;
        case 'edit-tpsl':
            return EventId.PERPS_POSITION_TPSL_CLICK;
        case 'market-close':
            return EventId.PERPS_POSITION_MARKET_CLOSE_CLICK;
        case 'limit-close':
            return EventId.PERPS_POSITION_LIMIT_CLOSE_CLICK;
        case 'cancel-order':
            return EventId.PERPS_ORDERS_CANCEL_CLICK;
        case 'cancel-all':
            return EventId.PERPS_ORDERS_CANCEL_ALL_CLICK;
        case 'close-all':
            return EventId.PERPS_POSITIONS_CLOSE_ALL_CLICK;
    }
}

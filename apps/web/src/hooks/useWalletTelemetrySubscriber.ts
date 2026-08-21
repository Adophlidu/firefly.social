'use client';

import { useEffect } from 'react';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import type { EventId } from '#/providers/types/Telemetry.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

// Events that can be sent from wallet iframe
type WalletTelemetryEvent =
    | EventId.EVENT_SWAP_SUBMIT
    | EventId.EVENT_SWAP_SUCCESS
    | EventId.EVENT_BRIDGE_SUBMIT
    | EventId.EVENT_BRIDGE_SUCCESS
    | EventId.EVENT_SWAP_SKIP_REVIEWS_DISABLE
    | EventId.EVENT_SWAP_CUSTOM_SLIPPAGE
    | EventId.FIREFLY_WALLET_RECEIVE_CLICK
    | EventId.FIREFLY_WALLET_SEND_CLICK
    | EventId.FIREFLY_WALLET_SWAP_CLICK
    | EventId.FIREFLY_WALLET_TOKENS_TAB_CLICK
    | EventId.FIREFLY_WALLET_TRANSACTIONS_TAB_CLICK
    | EventId.FIREFLY_WALLET_SEND_SUCCESS
    | EventId.FIREFLY_WALLET_TRANSACTION_CALL
    | EventId.FIREFLY_WALLET_TRANSACTION_SUBMIT_SUCCESS
    | EventId.FIREFLY_WALLET_SEND_RECIPIENT_SELECT
    | EventId.FIREFLY_WALLET_SEND_RECIPIENT_CHANGE_WALLET_CLICK
    | EventId.FIREFLY_WALLET_SEND_RECIPIENT_WALLET_CHANGE
    // bets/predict events
    | EventId.BETS_ACCOUNT_OPEN_SUCCESS
    | EventId.BETS_ADD_FUNDS_OPEN_SUCCESS
    | EventId.BETS_ADD_FUNDS_CLICK
    | EventId.BETS_WITHDRAW_FUNDS_OPEN_SUCCESS
    | EventId.BETS_WITHDRAW_FUNDS_CLICK
    | EventId.BETS_POSITIONS_LIST_OPEN_SUCCESS
    | EventId.BETS_ORDERS_LIST_OPEN_SUCCESS
    | EventId.BETS_ORDER_CANCEL_CLICK
    | EventId.BETS_ORDER_CANCEL_CONFIRM_CLICK
    | EventId.BETS_POSITION_CLOSE_OPEN_SUCCESS
    | EventId.BETS_POSITION_CLOSE_CLICK
    | EventId.BETS_CLAIM_PROCEEDS_OPEN_SUCCESS
    | EventId.BETS_CLAIM_PROCEEDS_CLICK
    | EventId.BETS_EXPLORE_BETS_OPEN_SUCCESS
    | EventId.BETS_RECENT_ACTIVITY_OPEN_SUCCESS
    | EventId.BETS_MARKET_BUY_OPEN_SUCCESS
    | EventId.BETS_MARKET_BUY_CLICK
    | EventId.BETS_MARKET_ORDER_TYPE_CHANGE_CLICK
    | EventId.BETS_MARKET_QUICK_BUY_OPEN_SUCCESS
    | EventId.BETS_MARKET_QUICK_BUY_CONFIRM_CLICK
    | EventId.BETS_LIMIT_EXPIRATION_CLICK
    | EventId.BETS_POSITION_SELL_OPEN_SUCCESS
    | EventId.BETS_MARKET_SELL_CLICK
    | EventId.BETS_VIEW_PRIVATE_KEY_PANEL_OPEN
    | EventId.BETS_SHOW_PRIVATE_KEY
    | EventId.BETS_PRIVATE_KEY_COPY_CLICK
    | EventId.BETS_DEPOSIT_VIA_CRYPTO_CLICK
    | EventId.BETS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN
    | EventId.BETS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN
    // perps events
    | EventId.PERPS_ACCOUNT_OPEN_SUCCESS
    | EventId.PERPS_ADD_FUNDS_OPEN_SUCCESS
    | EventId.PERPS_ADD_FUNDS_CLICK
    | EventId.PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS
    | EventId.PERPS_WITHDRAW_FUNDS_CLICK
    | EventId.PERPS_POSITIONS_LIST_OPEN_SUCCESS
    | EventId.PERPS_ORDERS_LIST_OPEN_SUCCESS
    | EventId.PERPS_TRADING_HISTORY_OPEN_SUCCESS
    | EventId.PERPS_ACCOUNT_ACTIVITIES_OPEN_SUCCESS
    | EventId.PERPS_POSITION_MARGIN_CLICK
    | EventId.PERPS_POSITION_MARGIN_CONFIRM
    | EventId.PERPS_POSITION_TPSL_CLICK
    | EventId.PERPS_POSITION_TPSL_CONFIRM
    | EventId.PERPS_POSITION_MARKET_CLOSE_CLICK
    | EventId.PERPS_POSITION_MARKET_CLOSE_CONFIRM
    | EventId.PERPS_POSITION_LIMIT_CLOSE_CLICK
    | EventId.PERPS_POSITION_LIMIT_CLOSE_CONFIRM
    | EventId.PERPS_ORDERS_CANCEL_CLICK
    | EventId.PERPS_ORDERS_CANCEL_CONFIRM
    | EventId.PERPS_ORDERS_CANCEL_ALL_CLICK
    | EventId.PERPS_ORDERS_CANCEL_ALL_CONFIRM
    | EventId.PERPS_POSITIONS_CLOSE_ALL_CLICK
    | EventId.PERPS_POSITIONS_CLOSE_ALL_CONFIRM
    | EventId.PERPS_MARKET_BUY_OPEN_SUCCESS
    | EventId.PERPS_MARKET_BUY_CLICK
    | EventId.PERPS_MARKET_SELL_OPEN_SUCCESS
    | EventId.PERPS_MARKET_SELL_CLICK
    | EventId.PERPS_ORDER_TYPE_CHANGE_CLICK;

interface WalletTelemetryEventData {
    event: WalletTelemetryEvent;
    [key: string]: unknown;
}

export function useWalletTelemetrySubscriber() {
    const subscribeToWalletEvents = useGlobalState((state) => state.subscribeToWalletEvents);

    useEffect(() => {
        const unsubscribe = subscribeToWalletEvents('wallet-telemetry', (data) => {
            const { event, ...params } = data as WalletTelemetryEventData;
            TelemetryProvider.captureEventInSafe(event, params);
        });
        return unsubscribe;
    }, [subscribeToWalletEvents]);
}

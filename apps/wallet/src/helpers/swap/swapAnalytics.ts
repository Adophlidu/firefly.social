import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

export enum WalletTelemetryEventId {
    // swap/bridge
    SWAP_SUBMIT = 'swap_submit',
    SWAP_SUCCESS = 'swap_success',
    BRIDGE_SUBMIT = 'bridge_submit',
    BRIDGE_SUCCESS = 'bridge_success',
    SWAP_SKIP_REVIEWS_DISABLE = 'swap_skip_reviews_disable',
    SWAP_CUSTOM_SLIPPAGE = 'swap_custom_slippage',

    // wallet click events
    WALLET_RECEIVE_CLICK = 'Firefly_wallet_receive_click',
    WALLET_SEND_CLICK = 'Firefly_wallet_send_click',
    WALLET_SWAP_CLICK = 'Firefly_wallet_swap_click',
    WALLET_TRANSFER_SUBMIT_CLICK = 'Firefly_wallet_transfer_submit_click',
    WALLET_TOKENS_TAB_CLICK = 'Firefly_wallet_tokens_tab_click',
    WALLET_TRANSACTIONS_TAB_CLICK = 'Firefly_wallet_transactions_tab_click',

    // wallet transaction events
    WALLET_SEND_SUCCESS = 'Firefly_wallet_send_success',
    WALLET_TRANSACTION_CALL = 'Firefly_wallet_transaction_call',
    // GA4 keeps 40 characters. The previous name was 41, so BigQuery stored it as "...succes".
    WALLET_TRANSACTION_SUBMIT_SUCCESS = 'Firefly_wallet_txn_submit_success',

    // recipient events
    WALLET_SEND_RECIPIENT_SELECT = 'Firefly_wallet_send_recipient_select',
    WALLET_SEND_RECIPIENT_CHANGE_WALLET_CLICK = 'Firefly_wallet_send_recipient_change_wallet_click',
    WALLET_SEND_RECIPIENT_WALLET_CHANGE = 'Firefly_wallet_send_recipient_wallet_change',

    // bets/predict events
    BETS_ACCOUNT_OPEN_SUCCESS = 'bets_account_open_success',
    BETS_ADD_FUNDS_OPEN_SUCCESS = 'bets_add_funds_open_success',
    BETS_ADD_FUNDS_CLICK = 'bets_add_funds_click',
    BETS_WITHDRAW_FUNDS_OPEN_SUCCESS = 'bets_withdraw_funds_open_success',
    BETS_WITHDRAW_FUNDS_CLICK = 'bets_withdraw_funds_click',
    BETS_POSITIONS_LIST_OPEN_SUCCESS = 'bets_positions_list_open_success',
    BETS_ORDERS_LIST_OPEN_SUCCESS = 'bets_orders_list_open_success',
    BETS_ORDER_CANCEL_CLICK = 'bets_order_cancel_click',
    BETS_ORDER_CANCEL_CONFIRM_CLICK = 'bets_order_cancel_confirm_click',
    BETS_POSITION_CLOSE_OPEN_SUCCESS = 'bets_position_close_open_success',
    BETS_POSITION_CLOSE_CLICK = 'bets_position_close_click',
    BETS_CLAIM_PROCEEDS_OPEN_SUCCESS = 'bets_claim_proceeds_open_success',
    BETS_CLAIM_PROCEEDS_CLICK = 'bets_claim_proceeds_click',
    BETS_AUTO_REDEEM_OPEN_SUCCESS = 'bets_auto_redeem_open_success',
    BETS_AUTO_REDEEM_CLICK = 'bets_auto_redeem_click',
    BETS_EXPLORE_BETS_OPEN_SUCCESS = 'bets_explore_bets_open_success',
    BETS_RECENT_ACTIVITY_OPEN_SUCCESS = 'bets_recent_activity_open_success',
    BETS_MARKET_BUY_OPEN_SUCCESS = 'bets_market_buy_open_success',
    BETS_MARKET_BUY_CLICK = 'bets_market_buy_click',
    BETS_MARKET_ORDER_TYPE_CHANGE_CLICK = 'bets_market_order_type_change_click',
    BETS_MARKET_QUICK_BUY_OPEN_SUCCESS = 'bets_market_quick_buy_open_success',
    BETS_MARKET_QUICK_BUY_CONFIRM_CLICK = 'bets_market_quick_buy_confirm_click',
    BETS_LIMIT_EXPIRATION_CLICK = 'bets_limit_expiration_click',
    BETS_POSITION_SELL_OPEN_SUCCESS = 'bets_position_sell_open_success',
    BETS_MARKET_SELL_CLICK = 'bets_market_sell_click',
    BETS_VIEW_PRIVATE_KEY_PANEL_OPEN = 'bets_view_private_key_panel_open',
    BETS_SHOW_PRIVATE_KEY = 'bets_show_private_key',
    BETS_PRIVATE_KEY_COPY_CLICK = 'bets_private_key_copy_click',
    BETS_DEPOSIT_VIA_CRYPTO_CLICK = 'bets_deposit_via_crypto_click',
    BETS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN = 'bets_deposit_via_crypto_change_chain',
    BETS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN = 'bets_deposit_via_crypto_change_token',
    // order funnel (#11605)
    BETS_MARKET_AMOUNT_INPUT = 'bets_market_amount_input',
    BETS_DEPOSIT_GATE_VIEW = 'bets_deposit_gate_view',
    BETS_DEPOSIT_GATE_CLICK = 'bets_deposit_gate_click',
    BETS_DEPOSIT_GATE_SUCCESS = 'bets_deposit_gate_success',
    BETS_MARKET_BUY_SUCCESS = 'bets_market_buy_success',

    // perps
    PERPS_ACCOUNT_OPEN_SUCCESS = 'perps_account_open_success',
    PERPS_ADD_FUNDS_OPEN_SUCCESS = 'perps_add_funds_open_success',
    PERPS_ADD_FUNDS_CLICK = 'perps_add_funds_click',
    PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS = 'perps_withdraw_funds_open_success',
    PERPS_WITHDRAW_FUNDS_CLICK = 'perps_withdraw_funds_click',
    PERPS_POSITIONS_LIST_OPEN_SUCCESS = 'perps_positions_list_open_success',
    PERPS_ORDERS_LIST_OPEN_SUCCESS = 'perps_orders_list_open_success',
    PERPS_TRADING_HISTORY_OPEN_SUCCESS = 'perps_trading_history_open_success',
    PERPS_ACCOUNT_ACTIVITIES_OPEN_SUCCESS = 'perps_account_activities_open_success',
    PERPS_POSITION_MARGIN_CLICK = 'perps_position_margin_click',
    PERPS_POSITION_MARGIN_CONFIRM = 'perps_position_margin_confirm',
    PERPS_POSITION_TPSL_CLICK = 'perps_position_TPSL_click',
    PERPS_POSITION_TPSL_CONFIRM = 'perps_position_TPSL_confirm',
    PERPS_POSITION_MARKET_CLOSE_CLICK = 'perps_position_market_close_click',
    PERPS_POSITION_MARKET_CLOSE_CONFIRM = 'perps_position_market_close_confirm',
    PERPS_POSITION_LIMIT_CLOSE_CLICK = 'perps_position_limit_close_click',
    PERPS_POSITION_LIMIT_CLOSE_CONFIRM = 'perps_position_limit_close_confirm',
    PERPS_ORDERS_CANCEL_CLICK = 'perps_orders_cancel_click',
    PERPS_ORDERS_CANCEL_CONFIRM = 'perps_orders_cancel_confirm',
    PERPS_ORDERS_CANCEL_ALL_CLICK = 'perps_orders_cancel_all_click',
    PERPS_ORDERS_CANCEL_ALL_CONFIRM = 'perps_orders_cancel_all_confirm',
    PERPS_POSITIONS_CLOSE_ALL_CLICK = 'perps_positions_close_all_click',
    PERPS_POSITIONS_CLOSE_ALL_CONFIRM = 'perps_positions_close_all_confirm',
    PERPS_MARKET_BUY_OPEN_SUCCESS = 'perps_market_buy_open_success',
    PERPS_MARKET_BUY_CLICK = 'perps_market_buy_click',
    PERPS_MARKET_SELL_OPEN_SUCCESS = 'perps_market_sell_open_success',
    PERPS_MARKET_SELL_CLICK = 'perps_market_sell_click',
    PERPS_ORDER_TYPE_CHANGE_CLICK = 'perps_order_type_change_click',
    // order funnel (#11604)
    PERPS_ORDER_AMOUNT_INPUT = 'perps_order_amount_input',
    PERPS_DEPOSIT_GATE_VIEW = 'perps_deposit_gate_view',
    PERPS_DEPOSIT_GATE_CLICK = 'perps_deposit_gate_click',
    PERPS_DEPOSIT_GATE_SUCCESS = 'perps_deposit_gate_success',
    PERPS_ORDER_SUCCESS = 'perps_order_success',
    PERPS_ACCOUNT_MODE_RESOLVED = 'perps_account_mode_resolved',
    // crypto-address deposit entries on the funding gate and the shared QR flow (#11606)
    PERPS_DEPOSIT_VIA_CRYPTO_CLICK = 'perps_deposit_via_crypto_click',
    PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN = 'perps_deposit_via_crypto_change_chain',
    PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN = 'perps_deposit_via_crypto_change_token',

    // cards (Renaiss)
    CARDS_ACCOUNT_OPEN_SUCCESS = 'cards_account_open_success',
    CARDS_TAB_OPEN_SUCCESS = 'cards_tab_open_success',
    CARDS_EXPLORE_CLICK = 'cards_explore_click',
    CARDS_BUYBACK_ACCEPT_CLICK = 'cards_buyback_accept_click',
    CARDS_BUYBACK_ACCEPT_SUCCESS = 'cards_buyback_accept_success',
    CARDS_DEPOSIT_CLICK = 'cards_deposit_click',
    CARDS_DEPOSIT_SUCCESS = 'cards_deposit_success',
    CARDS_WITHDRAW_CLICK = 'cards_withdraw_click',
    CARDS_WITHDRAW_SUCCESS = 'cards_withdraw_success',
}

export function captureWalletTelemetryEvent(event: WalletTelemetryEventId, params: Record<string, unknown>) {
    void iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
        type: 'wallet-telemetry',
        data: { event, ...params },
    });
}

export function captureWalletTelemetryEventAndWait(event: WalletTelemetryEventId, params: Record<string, unknown>) {
    return iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, {
        type: 'wallet-telemetry',
        data: { event, ...params },
    });
}

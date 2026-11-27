import type { PerpsIntent } from '@dimensiondev/iframe-bridge';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';

import { ARBITRUM_CHAIN_ID } from '#/constants/hyperliquid.js';
import {
    captureWalletTelemetryEvent,
    captureWalletTelemetryEventAndWait,
    WalletTelemetryEventId,
} from '#/helpers/swap/swapAnalytics.js';
import type { SwapToken } from '#/providers/swap/types.js';

interface TokenTransferParameters extends Record<string, unknown> {
    chain_id: string;
    target_chain_id: string;
    firefly_wallet_address: string;
    firefly_wallet_type: 'evm' | 'sol';
    token_type: 'native_token' | 'erc20_token' | 'spl_token';
    token_address?: string;
    token_symbol: string;
    token_name: string;
    token_amount: number;
    amount_usd: number;
}

interface PerpsDepositTelemetryOptions {
    depositToken: SwapToken;
    walletAddress: string;
    tokenAmount: number;
    amountUsd: number;
}

interface OrderParameters extends Record<string, unknown> {
    firefly_wallet_address?: string;
    token: string;
    order_type: 'market' | 'limit';
    price?: string;
    leverage: string;
    margin_mode: 'cross' | 'isolated';
    order_size: string;
    reduce_only: 'Y' | 'N';
    take_profit_price?: string;
    stop_loss_price?: string;
}

/** One opening of the order form, shared by the funnel events (#11604). */
interface OrderFormParameters extends Record<string, unknown> {
    firefly_wallet_address?: string;
    token: string;
    type: 'buy' | 'sell';
}

interface PerpsTelemetryEventParameters {
    [WalletTelemetryEventId.PERPS_ACCOUNT_OPEN_SUCCESS]: Record<string, never>;
    [WalletTelemetryEventId.PERPS_ADD_FUNDS_OPEN_SUCCESS]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_ADD_FUNDS_CLICK]: TokenTransferParameters;
    [WalletTelemetryEventId.PERPS_WITHDRAW_FUNDS_OPEN_SUCCESS]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_WITHDRAW_FUNDS_CLICK]: TokenTransferParameters;
    [WalletTelemetryEventId.PERPS_POSITIONS_LIST_OPEN_SUCCESS]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_ORDERS_LIST_OPEN_SUCCESS]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_TRADING_HISTORY_OPEN_SUCCESS]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_ACCOUNT_ACTIVITIES_OPEN_SUCCESS]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITION_MARGIN_CLICK]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITION_MARGIN_CONFIRM]: {
        firefly_wallet_address: string;
        amount_usd: number;
    };
    [WalletTelemetryEventId.PERPS_POSITION_TPSL_CLICK]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITION_TPSL_CONFIRM]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITION_MARKET_CLOSE_CLICK]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITION_MARKET_CLOSE_CONFIRM]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITION_LIMIT_CLOSE_CLICK]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITION_LIMIT_CLOSE_CONFIRM]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_ORDERS_CANCEL_CLICK]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_ORDERS_CANCEL_CONFIRM]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_ORDERS_CANCEL_ALL_CLICK]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_ORDERS_CANCEL_ALL_CONFIRM]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITIONS_CLOSE_ALL_CLICK]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_POSITIONS_CLOSE_ALL_CONFIRM]: { firefly_wallet_address: string };
    [WalletTelemetryEventId.PERPS_MARKET_BUY_OPEN_SUCCESS]: {
        firefly_wallet_address?: string;
        token: string;
    };
    [WalletTelemetryEventId.PERPS_MARKET_BUY_CLICK]: OrderParameters;
    [WalletTelemetryEventId.PERPS_MARKET_SELL_OPEN_SUCCESS]: {
        firefly_wallet_address?: string;
        token: string;
    };
    [WalletTelemetryEventId.PERPS_MARKET_SELL_CLICK]: OrderParameters;
    [WalletTelemetryEventId.PERPS_ORDER_TYPE_CHANGE_CLICK]: {
        firefly_wallet_address?: string;
        token: string;
        type: 'buy' | 'sell';
        order_type: 'market' | 'limit';
        target_order_type: 'market' | 'limit';
    };
    [WalletTelemetryEventId.PERPS_ORDER_AMOUNT_INPUT]: OrderFormParameters;
    [WalletTelemetryEventId.PERPS_DEPOSIT_GATE_VIEW]: OrderFormParameters;
    [WalletTelemetryEventId.PERPS_DEPOSIT_GATE_CLICK]: OrderFormParameters & { shortfall_usd?: string };
    [WalletTelemetryEventId.PERPS_DEPOSIT_GATE_SUCCESS]: {
        firefly_wallet_address?: string;
        amount_usd: number;
    };
    /** Crypto-address deposit on the funding gate and the shared QR flow (#11606). */
    [WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CLICK]: {
        chain_id?: string;
    };
    [WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN]: {
        chain_id: string;
    };
    [WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN]: {
        chain_id: string;
        token_symbol: string;
    };
    [WalletTelemetryEventId.PERPS_ORDER_SUCCESS]: OrderFormParameters & {
        order_type: 'market' | 'limit';
        order_outcome: 'filled' | 'resting' | 'unknown';
    };
    /** How long the account-mode checks kept the guarded page waiting (#11611). */
    [WalletTelemetryEventId.PERPS_ACCOUNT_MODE_RESOLVED]: {
        duration_ms: number;
        requirement: 'allowed' | 'needs-funding' | 'auto-switch' | 'needs-confirmation';
    };
}

type PerpsTelemetryEventId = keyof PerpsTelemetryEventParameters;

type PerpsActionIntent = Extract<
    PerpsIntent,
    {
        kind: 'add-margin' | 'edit-tpsl' | 'market-close' | 'limit-close' | 'cancel-order' | 'cancel-all' | 'close-all';
    }
>;

export function isPerpsActionIntent(intent: PerpsIntent): intent is PerpsActionIntent {
    switch (intent.kind) {
        case 'add-margin':
        case 'edit-tpsl':
        case 'market-close':
        case 'limit-close':
        case 'cancel-order':
        case 'cancel-all':
        case 'close-all':
            return true;
        default:
            return false;
    }
}

function resolvePerpsActionClickEvent(intent: PerpsActionIntent) {
    switch (intent.kind) {
        case 'add-margin':
            return WalletTelemetryEventId.PERPS_POSITION_MARGIN_CLICK;
        case 'edit-tpsl':
            return WalletTelemetryEventId.PERPS_POSITION_TPSL_CLICK;
        case 'market-close':
            return WalletTelemetryEventId.PERPS_POSITION_MARKET_CLOSE_CLICK;
        case 'limit-close':
            return WalletTelemetryEventId.PERPS_POSITION_LIMIT_CLOSE_CLICK;
        case 'cancel-order':
            return WalletTelemetryEventId.PERPS_ORDERS_CANCEL_CLICK;
        case 'cancel-all':
            return WalletTelemetryEventId.PERPS_ORDERS_CANCEL_ALL_CLICK;
        case 'close-all':
            return WalletTelemetryEventId.PERPS_POSITIONS_CLOSE_ALL_CLICK;
    }
}

function resolvePerpsActionConfirmEvent(intent: PerpsActionIntent) {
    switch (intent.kind) {
        case 'add-margin':
            return WalletTelemetryEventId.PERPS_POSITION_MARGIN_CONFIRM;
        case 'edit-tpsl':
            return WalletTelemetryEventId.PERPS_POSITION_TPSL_CONFIRM;
        case 'market-close':
            return WalletTelemetryEventId.PERPS_POSITION_MARKET_CLOSE_CONFIRM;
        case 'limit-close':
            return WalletTelemetryEventId.PERPS_POSITION_LIMIT_CLOSE_CONFIRM;
        case 'cancel-order':
            return WalletTelemetryEventId.PERPS_ORDERS_CANCEL_CONFIRM;
        case 'cancel-all':
            return WalletTelemetryEventId.PERPS_ORDERS_CANCEL_ALL_CONFIRM;
        case 'close-all':
            return WalletTelemetryEventId.PERPS_POSITIONS_CLOSE_ALL_CONFIRM;
    }
}

function getPerpsActionConfirmParameters(intent: PerpsActionIntent, fireflyWalletAddress: string, amountUsd?: number) {
    const parameters = { firefly_wallet_address: fireflyWalletAddress };
    return intent.kind === 'add-margin' ? { ...parameters, amount_usd: amountUsd ?? 0 } : parameters;
}

export function capturePerpsWalletEvent<E extends PerpsTelemetryEventId>(
    event: E,
    parameters: PerpsTelemetryEventParameters[E],
) {
    captureWalletTelemetryEvent(event, parameters);
}

export function capturePerpsWalletEventAndWait<E extends PerpsTelemetryEventId>(
    event: E,
    parameters: PerpsTelemetryEventParameters[E],
) {
    return captureWalletTelemetryEventAndWait(event, parameters);
}

export function formatPerpsTelemetryToken(coin: string, maxLeverage?: number) {
    const market = coin.endsWith('-USDC') ? coin : `${coin}-USDC`;
    return maxLeverage ? `${market}-${maxLeverage}x` : market;
}

export function createPerpsDepositTelemetryParameters({
    depositToken,
    walletAddress,
    tokenAmount,
    amountUsd,
}: PerpsDepositTelemetryOptions): TokenTransferParameters {
    const isSolana = isSolanaChain(depositToken.chainId);
    const isNative = isNativeTokenAddress(depositToken.address);
    return {
        chain_id: String(depositToken.chainId),
        target_chain_id: String(ARBITRUM_CHAIN_ID),
        firefly_wallet_address: walletAddress,
        firefly_wallet_type: isSolana ? 'sol' : 'evm',
        token_type: isNative ? 'native_token' : isSolana ? 'spl_token' : 'erc20_token',
        token_address: isNative ? undefined : depositToken.address,
        token_symbol: depositToken.symbol,
        token_name: depositToken.name,
        token_amount: tokenAmount,
        amount_usd: amountUsd,
    };
}

export function capturePerpsActionClickAndWait(intent: PerpsActionIntent, fireflyWalletAddress: string) {
    const parameters = { firefly_wallet_address: fireflyWalletAddress };
    return capturePerpsWalletEventAndWait(resolvePerpsActionClickEvent(intent), parameters);
}

export function capturePerpsActionConfirmAndWait(
    intent: PerpsActionIntent,
    fireflyWalletAddress: string,
    amountUsd?: number,
) {
    return capturePerpsWalletEventAndWait(
        resolvePerpsActionConfirmEvent(intent),
        getPerpsActionConfirmParameters(intent, fireflyWalletAddress, amountUsd),
    );
}

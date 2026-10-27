import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';

/** The send fields every telemetry event shares, in the shape both send paths have them. */
export interface SendTelemetryValues {
    to: string;
    recipient?: { source?: unknown; handle?: string; avatar?: string; fireflyId?: string };
    token: { chainId: number; symbol: string };
}

/** The send has started: its signature/legs are about to run. */
export function captureSendCall({
    values,
    walletAddress,
    walletType,
}: {
    values: SendTelemetryValues;
    walletAddress: string | null | undefined;
    walletType: 'evm' | 'sol';
}) {
    captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TRANSACTION_CALL, {
        txn_type: 'transfer',
        firefly_wallet_address: walletAddress,
        firefly_wallet_type: walletType,
        use_firefly_transfer: true,
        recipient_type: values.recipient?.source ? 'social_user' : 'onchain_address',
        recipient_social_handle: values.recipient?.handle ?? undefined,
    });
}

/** The on-chain transaction landed: its record and the completed send. */
export function captureSendSuccess({
    values,
    walletAddress,
    walletType,
    amount,
    hash,
}: {
    values: SendTelemetryValues;
    walletAddress: string | null | undefined;
    walletType: 'evm' | 'sol';
    /** Token units actually sent. */
    amount: string;
    hash: string;
}) {
    captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_TRANSACTION_SUBMIT_SUCCESS, {
        txn_type: 'transfer',
        txn_hash: hash,
        firefly_wallet_address: walletAddress,
        firefly_wallet_type: walletType,
        chain_id: values.token.chainId,
        target_wallet_address: values.to,
        use_firefly_transfer: true,
        recipient_type: values.recipient?.source ? 'social_user' : 'onchain_address',
        recipient_social_handle: values.recipient?.handle ?? undefined,
        token_symbol: values.token.symbol,
        token_amount: Number(amount),
    });
    captureWalletTelemetryEvent(WalletTelemetryEventId.WALLET_SEND_SUCCESS, {
        wallet_address: walletAddress,
        target_wallet_address: values.to,
        target_firefly_account_id: values.recipient?.fireflyId ?? undefined,
        amount: Number(amount),
        currency: values.token.symbol,
        chain_id: values.token.chainId,
    });
}

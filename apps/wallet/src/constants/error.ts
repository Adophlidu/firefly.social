export const FIREFLY_API_ERROR_CODES = {
    InvalidParameter: 1001,
    PinCodeRequired: 2653,
    /** Cards: the daily allowance of withdrawals is used up (resets at the next UTC midnight). */
    RenaissWithdrawQuotaExceeded: 2720,
};

/** EIP-1193 provider error codes the embedded wallet raises itself. */
export const EVM_PROVIDER_RPC_ERROR_CODES = {
    /** The request targets a chain other than the one the wallet is connected to. */
    ChainDisconnected: 4901,
    /** The requested chain is not in the wallet's chain list. */
    UnrecognizedChain: 4902,
} as const;

export class EvmProviderRpcError extends Error {
    override name = 'EvmProviderRpcError';

    constructor(
        message: string,
        public code: number,
    ) {
        super(message);
    }
}

export class InvalidPolymarketAccountError extends Error {
    override name = 'InvalidPolymarketAccountError';
}

export class MarketNotFoundError extends Error {
    override name = 'MarketNotFoundError';

    constructor(message = 'Market not found') {
        super(message);
    }
}

export class InsufficientGasError extends Error {
    override name = 'InsufficientGasError';

    constructor(message = 'Insufficient gas') {
        super(message);
    }

    static is(error: unknown): error is InsufficientGasError {
        return error instanceof InsufficientGasError;
    }
}

export class FundsNotArrivedError extends Error {
    override name = 'FundsNotArrivedError';

    constructor(message = 'The withdrawn funds have not arrived in your wallet yet') {
        super(message);
    }

    static is(error: unknown): error is FundsNotArrivedError {
        return error instanceof FundsNotArrivedError;
    }
}

/**
 * Raised when a submitted transaction leaves the browser and its outcome cannot be proven
 * (e.g. network drop, timeout, or an accepted response with no hash). Callers must not fall
 * back to a second transaction or treat the transfer as definitively failed.
 */
export class TransactionStatusUncertainError extends Error {
    override readonly name = 'TransactionStatusUncertainError';

    constructor(message = 'Transaction status could not be confirmed', options?: ErrorOptions) {
        super(message, options);
    }

    static is(error: unknown): error is TransactionStatusUncertainError {
        return error instanceof TransactionStatusUncertainError;
    }
}

export class BelowMinimumDepositError extends Error {
    override name = 'BelowMinimumDepositError';

    constructor(message = 'The deposit amount is below the Hyperliquid minimum') {
        super(message);
    }

    static is(error: unknown): error is BelowMinimumDepositError {
        return error instanceof BelowMinimumDepositError;
    }
}

export class EmailCodeLimitExceededError extends Error {
    override name = 'EmailCodeLimitExceededError';

    constructor(message = 'Email code limit exceeded') {
        super(message);
    }
}

export class FireflyApiError extends Error {
    override name = 'FireflyApiError';
    public code?: number;

    constructor(message: string, code?: number) {
        super(message);
        this.code = code;
    }
}

export type PerpsLedgerKind =
    | 'deposit'
    | 'withdraw'
    | 'received'
    | 'sent'
    | 'to-perps'
    | 'to-spot'
    | 'vault-deposit'
    | 'vault-withdraw'
    | 'liquidation'
    | 'reward'
    | 'other';

export interface PerpsLedgerEntry {
    kind: PerpsLedgerKind;
    /** USD (or `token`) amount, positive when it came into the account and negative when it left. */
    amount?: number;
    /** Set when the amount is not in USDC. */
    token?: string;
    /** Hyperliquid's type name, shown for the kinds this page does not label. */
    type: string;
}

/** The fields of a `userNonFundingLedgerUpdates` delta the transfer list reads; all optional across types. */
export interface PerpsLedgerDelta {
    type: string;
    usdc?: string;
    amount?: string;
    usdcValue?: string;
    token?: string;
    user?: string;
    destination?: string;
    toPerp?: boolean;
    netWithdrawnUsd?: string;
}

function toNumber(value: string | undefined) {
    const number = Number(value);
    return value === undefined || !Number.isFinite(number) ? undefined : number;
}

function signed(value: number | undefined, incoming: boolean) {
    return value === undefined ? undefined : incoming ? Math.abs(value) : -Math.abs(value);
}

/** Which way a ledger update moved money for `address`, and how much. */
export function describePerpsLedgerUpdate(delta: PerpsLedgerDelta, address: string): PerpsLedgerEntry {
    const { type } = delta;
    switch (type) {
        case 'deposit':
            return { kind: 'deposit', amount: signed(toNumber(delta.usdc), true), type };
        case 'withdraw':
            return { kind: 'withdraw', amount: signed(toNumber(delta.usdc), false), type };
        case 'internalTransfer':
        case 'subAccountTransfer':
        case 'send':
        case 'spotTransfer': {
            const incoming = delta.destination?.toLowerCase() === address.toLowerCase();
            const isUsdc = !delta.token || delta.token.startsWith('USDC');
            const value = isUsdc ? toNumber(delta.usdc ?? delta.usdcValue ?? delta.amount) : toNumber(delta.amount);
            return {
                kind: incoming ? 'received' : 'sent',
                amount: signed(value, incoming),
                token: isUsdc ? undefined : delta.token?.split(':')[0],
                type,
            };
        }
        case 'accountClassTransfer':
            return {
                kind: delta.toPerp ? 'to-perps' : 'to-spot',
                amount: signed(toNumber(delta.usdc), !!delta.toPerp),
                type,
            };
        case 'vaultDeposit':
            return { kind: 'vault-deposit', amount: signed(toNumber(delta.usdc), false), type };
        case 'vaultWithdraw':
            return { kind: 'vault-withdraw', amount: signed(toNumber(delta.netWithdrawnUsd), true), type };
        case 'vaultDistribution':
            return { kind: 'vault-withdraw', amount: signed(toNumber(delta.usdc), true), type };
        case 'liquidation':
            return { kind: 'liquidation', type };
        case 'rewardsClaim':
            return {
                kind: 'reward',
                amount: signed(toNumber(delta.amount), true),
                token: delta.token?.startsWith('USDC') ? undefined : delta.token,
                type,
            };
        default:
            return { kind: 'other', type };
    }
}

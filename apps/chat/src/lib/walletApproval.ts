import { t } from '@lingui/core/macro';
import type { EveDynamicToolPart } from 'eve/client';

/**
 * Web counterpart of firefly_agent's `describeWalletApproval`.
 *
 * eve builds an approval prompt as `Approve tool call: <toolName>`. The
 * arguments live on `inputRequest.action`; the default client projection
 * drops `action`, so the card also falls back to the tool part itself.
 */

const SIGN_MESSAGE_TOOL = 'firefly_wallet_sign_message';
const SIGN_TYPED_DATA_TOOL = 'firefly_wallet_sign_typed_data';
const SIGN_TRANSACTION_TOOL = 'firefly_wallet_sign_transaction';
const SEND_TRANSACTION_TOOL = 'firefly_wallet_send_transaction';

const MONEY_MOVING_TYPES = [
    'permit',
    'permitsingle',
    'permitbatch',
    'permittransferfrom',
    'permitbatchtransferfrom',
    'permitwitnesstransferfrom',
    'safetx',
    'delegation',
];

const OPAQUE_HASH = /^0x[0-9a-fA-F]{64}$/;
const ERC20_TRANSFER = '0xa9059cbb';
const ERC20_APPROVE = '0x095ea7b3';
const UNLIMITED = (2n ** 256n - 1n).toString();

interface EvmChain {
    name: string;
    symbol: string;
    testnet?: true;
}

const EVM_CHAINS: Record<number, EvmChain> = {
    1: { name: 'Ethereum', symbol: 'ETH' },
    10: { name: 'Optimism', symbol: 'ETH' },
    56: { name: 'BNB Chain', symbol: 'BNB' },
    137: { name: 'Polygon', symbol: 'POL' },
    8453: { name: 'Base', symbol: 'ETH' },
    42161: { name: 'Arbitrum One', symbol: 'ETH' },
    43114: { name: 'Avalanche', symbol: 'AVAX' },
    59144: { name: 'Linea', symbol: 'ETH' },
    97: { name: 'BNB Chain Testnet', symbol: 'tBNB', testnet: true },
    84532: { name: 'Base Sepolia', symbol: 'ETH', testnet: true },
    421614: { name: 'Arbitrum Sepolia', symbol: 'ETH', testnet: true },
    11155111: { name: 'Sepolia', symbol: 'ETH', testnet: true },
    11155420: { name: 'Optimism Sepolia', symbol: 'ETH', testnet: true },
};

export interface ApprovalAction {
    toolName?: unknown;
    input?: unknown;
}

export interface WalletApprovalRow {
    label: string;
    value: string;
}

export interface WalletApprovalView {
    headline: string;
    warnings: string[];
    rows: WalletApprovalRow[];
    payload?: string;
}

function asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function readAction(value: unknown): ApprovalAction | undefined {
    if (!value || typeof value !== 'object' || !('action' in value)) return undefined;
    const action = value.action;
    if (!action || typeof action !== 'object' || Array.isArray(action)) return undefined;
    return {
        toolName: 'toolName' in action ? action.toolName : undefined,
        input: 'input' in action ? action.input : undefined,
    };
}

/**
 * The wallet call being approved: `inputRequest.action` when the projection
 * kept it, otherwise the tool part's own name and input.
 */
export function resolveApprovalAction(part: EveDynamicToolPart): ApprovalAction {
    const fromRequest = readAction(part.toolMetadata?.eve?.inputRequest);
    if (fromRequest && typeof fromRequest.toolName === 'string') return fromRequest;
    return { toolName: part.toolName, input: part.input };
}

function decodeHexMessage(raw: string): string {
    if (!/^0x[0-9a-fA-F]*$/.test(raw) || raw.length % 2 !== 0) return raw;

    try {
        const hex = raw.slice(2);
        const bytes = new Uint8Array(hex.length / 2);
        for (let i = 0; i < hex.length; i += 2) bytes[i / 2] = Number.parseInt(hex.slice(i, i + 2), 16);

        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        return text.trim() ? text : raw;
    } catch {
        return raw;
    }
}

function hexToBigInt(value: string | undefined): bigint {
    if (!value) return 0n;

    try {
        return BigInt(value);
    } catch {
        return 0n;
    }
}

function formatUnits(raw: string, decimals: number): string {
    let value: bigint;
    try {
        value = BigInt(raw);
    } catch {
        return raw;
    }

    if (decimals <= 0) return value.toString();

    const base = 10n ** BigInt(decimals);
    const whole = value / base;
    const fraction = (value % base).toString().padStart(decimals, '0').replace(/0+$/, '');

    return fraction ? `${whole}.${fraction}` : whole.toString();
}

function shortAddress(address: string): string {
    return address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

function classifyMessageRisk(message: string): string[] {
    if (!OPAQUE_HASH.test(message.trim())) return [];
    return [
        t`This is a bare 32-byte hash, not readable text. Nobody can tell what it authorizes — it may be a transaction or an allowance. Only sign it if you know exactly what produced it.`,
    ];
}

function classifyTypedDataRisk(typedData: Record<string, unknown>): string[] {
    const primaryType = typeof typedData.primaryType === 'string' ? typedData.primaryType : '';
    if (!MONEY_MOVING_TYPES.includes(primaryType.toLowerCase())) return [];
    return [
        t`"${primaryType}" is a spending authorization, not a plain message. Signing it lets the holder move your tokens without any further confirmation. Make sure you know which token, which spender, and how much.`,
    ];
}

interface TransactionLike {
    chain_id?: number;
    to?: string;
    value?: string;
    data?: string;
    nonce?: number;
    gas_limit?: string;
    max_fee_per_gas?: string;
    gasPrice?: string;
}

function classifyTransaction(input: TransactionLike): {
    action: string;
    chainName: string;
    testnet: boolean;
    warnings: string[];
} {
    const warnings: string[] = [];
    const chain = input.chain_id === undefined ? undefined : EVM_CHAINS[input.chain_id];
    const chainName = chain?.name ?? (input.chain_id === undefined ? t`unknown` : t`chain ${input.chain_id}`);
    const symbol = chain?.symbol ?? t`native token`;
    const data = input.data && input.data !== '0x' ? input.data : '';
    const value = hexToBigInt(input.value);

    let action: string;

    if (!input.to && data) {
        action = t`Deploy a new contract`;
        warnings.push(t`This deploys a contract rather than calling one. Nothing here says what the contract does.`);
    } else if (data.startsWith(ERC20_TRANSFER) && data.length >= 138) {
        const recipient = `0x${data.slice(34, 74)}`;
        const amount = hexToBigInt(`0x${data.slice(74, 138)}`);
        action = t`Transfer ${amount.toString()} units of the token at ${shortAddress(input.to ?? '')} to ${shortAddress(recipient)}`;
    } else if (data.startsWith(ERC20_APPROVE) && data.length >= 138) {
        const spender = `0x${data.slice(34, 74)}`;
        const amount = hexToBigInt(`0x${data.slice(74, 138)}`);
        const unlimited = amount.toString() === UNLIMITED;
        action = unlimited
            ? t`Approve ${shortAddress(spender)} to spend an UNLIMITED amount of the token at ${shortAddress(input.to ?? '')}`
            : t`Approve ${shortAddress(spender)} to spend ${amount.toString()} units of the token at ${shortAddress(input.to ?? '')}`;
        warnings.push(
            unlimited
                ? t`This is an unlimited approval. ${shortAddress(spender)} can move this token out of the wallet at any time, with no further confirmation, until the approval is revoked.`
                : t`This grants ${shortAddress(spender)} the right to move this token out of the wallet without another confirmation. It stays in force until it is spent or revoked.`,
        );
    } else if (data) {
        action =
            value > 0n
                ? t`Call the contract at ${shortAddress(input.to ?? '')} with ${formatUnits(value.toString(), 18)} ${symbol}`
                : t`Call the contract at ${shortAddress(input.to ?? '')}`;
        warnings.push(
            t`The calldata is not a plain transfer or approval, so what this call does cannot be read off the transaction. Only send it if you know what produced it (${data.slice(0, 10)}…).`,
        );
    } else if (value > 0n) {
        action = t`Send ${formatUnits(value.toString(), 18)} ${symbol} to ${shortAddress(input.to ?? '')}`;
    } else {
        action = t`Send a zero-value transaction to ${shortAddress(input.to ?? '')}`;
    }

    return { action, chainName, testnet: chain?.testnet === true, warnings };
}

function maxGasCost(input: TransactionLike): { formatted: string; symbol: string } {
    const gas = hexToBigInt(String(input.gas_limit));
    const price = hexToBigInt(input.max_fee_per_gas ?? input.gasPrice);
    const wei = (gas * price).toString();
    return {
        formatted: formatUnits(wei, 18),
        symbol: (input.chain_id === undefined ? undefined : EVM_CHAINS[input.chain_id]?.symbol) ?? t`native token`,
    };
}

function prettyJson(value: unknown): string {
    try {
        return JSON.stringify(value ?? {}, null, 2);
    } catch {
        return String(value);
    }
}

/**
 * Structured payload for a wallet-signature approval, or null when this is
 * not a Firefly wallet signing call.
 */
export function describeWalletApproval(action: ApprovalAction | undefined): WalletApprovalView | null {
    if (!action || typeof action.toolName !== 'string') return null;
    const input = asRecord(action.input);

    if (action.toolName === SIGN_MESSAGE_TOOL) {
        const message = typeof input.message === 'string' ? input.message : '';
        const chain = input.chain === 'solana' ? 'Solana' : 'EVM';
        return {
            headline: t`Sign this message with your Firefly ${chain} wallet?`,
            warnings: classifyMessageRisk(message),
            rows: [],
            payload: decodeHexMessage(message),
        };
    }

    if (action.toolName === SIGN_TYPED_DATA_TOOL) {
        const typedData = asRecord(input.typed_data);
        const domain = asRecord(typedData.domain);
        const primaryType = typeof typedData.primaryType === 'string' ? typedData.primaryType : t`unknown`;
        const rows: WalletApprovalRow[] = [{ label: t`Type`, value: primaryType }];
        if (typeof domain.name === 'string') rows.push({ label: t`Domain`, value: domain.name });
        if (typeof domain.chainId === 'string' || typeof domain.chainId === 'number') {
            rows.push({ label: t`Chain ID`, value: String(domain.chainId) });
        }
        if (typeof domain.verifyingContract === 'string') {
            rows.push({ label: t`Contract`, value: domain.verifyingContract });
        }
        return {
            headline: t`Sign this structured data with your Firefly wallet?`,
            warnings: classifyTypedDataRisk(typedData),
            rows,
            payload: prettyJson(typedData.message ?? {}),
        };
    }

    if (action.toolName === SIGN_TRANSACTION_TOOL || action.toolName === SEND_TRANSACTION_TOOL) {
        const sending = action.toolName === SEND_TRANSACTION_TOOL;
        const transaction: TransactionLike = {
            ...(typeof input.chain_id === 'number' ? { chain_id: input.chain_id } : {}),
            ...(typeof input.to === 'string' ? { to: input.to } : {}),
            ...(typeof input.value === 'string' ? { value: input.value } : {}),
            ...(typeof input.data === 'string' ? { data: input.data } : {}),
            ...(typeof input.nonce === 'number' ? { nonce: input.nonce } : {}),
            ...(typeof input.gas_limit === 'string' ? { gas_limit: input.gas_limit } : {}),
            ...(typeof input.max_fee_per_gas === 'string' ? { max_fee_per_gas: input.max_fee_per_gas } : {}),
            ...(typeof input.gasPrice === 'string' ? { gasPrice: input.gasPrice } : {}),
        };
        const summary = classifyTransaction(transaction);
        const gas = maxGasCost(transaction);
        const chainValue = summary.testnet ? t`${summary.chainName} (testnet — no real value)` : summary.chainName;

        const rows: WalletApprovalRow[] = [
            { label: t`Action`, value: summary.action },
            { label: t`Chain`, value: chainValue },
        ];
        if (typeof transaction.to === 'string') rows.push({ label: t`To`, value: transaction.to });
        if (typeof transaction.nonce === 'number') rows.push({ label: t`Nonce`, value: String(transaction.nonce) });
        rows.push({ label: t`Gas at most`, value: `${gas.formatted} ${gas.symbol}` });

        const calldata =
            typeof transaction.data === 'string' && transaction.data !== '0x' ? transaction.data : undefined;

        return {
            headline: sending
                ? t`Send this transaction from your Firefly wallet on ${summary.chainName}?`
                : t`Sign this transaction on ${summary.chainName}? It is not broadcast now, but anyone holding the signature can broadcast it later.`,
            warnings: summary.warnings,
            rows,
            payload: calldata,
        };
    }

    return null;
}

export function describeWalletApprovalFromPart(part: EveDynamicToolPart): WalletApprovalView | null {
    return describeWalletApproval(resolveApprovalAction(part));
}

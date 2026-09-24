import { SITE_HOSTNAME } from '@dimensiondev/constants/static';
import { chains } from '@dimensiondev/web3/chains/eth';
import { getChainName } from '@dimensiondev/web3/chains/getChainName';
import type { Transaction, VersionedTransaction } from '@solana/web3.js';
import { bytesToHex, formatEther, hexToBytes, isHex } from 'viem';

/** Human-readable facts about a signing request, shown to the user before the PIN prompt. */
export type SignRequestSummary =
    | PersonalSignSummary
    | TypedDataSummary
    | EvmTransactionSummary
    | SolanaTransactionSummary
    | SolanaMessageSummary;

export interface PersonalSignSummary {
    kind: 'personalSign';
    chainId: number;
    /** Decoded UTF-8 text when the message is valid text, otherwise the hex payload. */
    text: string;
    isHex: boolean;
}

export interface TypedDataSummary {
    kind: 'typedData';
    chainId: number;
    primaryType: string;
    domainName?: string;
    domainChainId?: string;
    verifyingContract?: string;
    fields: Array<{ key: string; value: string }>;
    raw: string;
}

export interface EvmTransactionSummary {
    kind: 'evmTransaction';
    chainId: number;
    chainName: string;
    to?: string;
    /** Native value formatted with the chain's native symbol, e.g. `0.5 ETH`. */
    valueLabel: string;
    selector?: string;
    /** Selector plus the first bytes of calldata, for a glance at what is called. */
    dataPreview?: string;
    dataByteLength: number;
    rawData?: string;
}

export interface SolanaTransactionSummary {
    kind: 'solanaTransaction';
    instructionCount: number;
    programs: Array<{ address: string; name?: string }>;
    feePayer?: string;
    rawBase64?: string;
}

export interface SolanaMessageSummary {
    kind: 'solanaMessage';
    text: string;
    isHex: boolean;
}

export interface SignRequestOrigin {
    /** Host name shown to the user; falls back to "Firefly" when the host passed nothing. */
    label: string;
    isFirstParty: boolean;
}

const FIELD_VALUE_MAX_LENGTH = 80;
const CALLDATA_PREVIEW_BYTES = 36;

const SOLANA_PROGRAM_NAMES: Record<string, string> = {
    '11111111111111111111111111111111': 'System Program',
    TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA: 'Token Program',
    TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb: 'Token-2022 Program',
    ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL: 'Associated Token Program',
    ComputeBudget111111111111111111111111111111: 'Compute Budget',
    MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr: 'Memo Program',
};

export function shortenAddress(address: string): string {
    if (address.length <= 13) return address;
    return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function truncate(value: string, maxLength: number): string {
    return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value;
}

/**
 * Decodes bytes as UTF-8 only when every byte is valid and the result contains
 * no control characters besides whitespace, so binary payloads stay hex.
 */
function decodeTextStrict(bytes: Uint8Array): string | null {
    try {
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        // eslint-disable-next-line no-control-regex
        return /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text) ? null : text;
    } catch {
        return null;
    }
}

export function summarizePersonalSignMessage(message: string, chainId: number): PersonalSignSummary {
    if (!isHex(message)) return { kind: 'personalSign', chainId, text: message, isHex: false };

    const text = decodeTextStrict(hexToBytes(message));
    return text === null
        ? { kind: 'personalSign', chainId, text: message, isHex: true }
        : { kind: 'personalSign', chainId, text, isHex: false };
}

function stringifyField(value: unknown): string {
    if (typeof value === 'string') return truncate(value, FIELD_VALUE_MAX_LENGTH);
    if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean') return String(value);
    if (value === null || value === undefined) return String(value);
    return truncate(JSON.stringify(value), FIELD_VALUE_MAX_LENGTH);
}

export function summarizeTypedData(typedDataJson: string, chainId: number): TypedDataSummary | null {
    let parsed: unknown;
    try {
        parsed = JSON.parse(typedDataJson);
    } catch {
        return null;
    }

    if (!parsed || typeof parsed !== 'object') return null;

    const { primaryType, domain, message } = parsed as {
        primaryType?: unknown;
        domain?: Record<string, unknown>;
        message?: Record<string, unknown>;
    };
    const domainRecord = domain && typeof domain === 'object' ? domain : {};
    const messageRecord = message && typeof message === 'object' ? message : {};

    return {
        kind: 'typedData',
        chainId,
        primaryType: typeof primaryType === 'string' ? primaryType : 'Unknown',
        domainName: typeof domainRecord.name === 'string' ? domainRecord.name : undefined,
        domainChainId: domainRecord.chainId === undefined ? undefined : stringifyField(domainRecord.chainId),
        verifyingContract:
            typeof domainRecord.verifyingContract === 'string' ? domainRecord.verifyingContract : undefined,
        fields: Object.entries(messageRecord).map(([key, value]) => ({ key, value: stringifyField(value) })),
        raw: JSON.stringify(parsed, null, 2),
    };
}

function parseWeiValue(value: unknown): bigint {
    if (typeof value === 'bigint') return value;
    if (typeof value === 'number') return BigInt(Math.trunc(value));
    if (typeof value !== 'string' || !value) return 0n;

    try {
        return BigInt(value);
    } catch {
        return 0n;
    }
}

export function summarizeEvmTransaction(
    tx: { to?: unknown; value?: unknown; data?: unknown },
    chainId: number,
): EvmTransactionSummary {
    const symbol = chains.find((chain) => chain.id === chainId)?.nativeCurrency.symbol ?? 'ETH';
    const data = typeof tx.data === 'string' && isHex(tx.data) ? tx.data : undefined;
    const dataByteLength = data ? Math.floor((data.length - 2) / 2) : 0;
    const hasCalldata = dataByteLength > 0;
    const selector = dataByteLength >= 4 ? data?.slice(0, 10) : undefined;

    return {
        kind: 'evmTransaction',
        chainId,
        chainName: getChainName(chainId) ?? String(chainId),
        to: typeof tx.to === 'string' && tx.to ? tx.to : undefined,
        valueLabel: `${formatEther(parseWeiValue(tx.value))} ${symbol}`,
        selector,
        dataPreview: hasCalldata ? truncate(data ?? '', 2 + (4 + CALLDATA_PREVIEW_BYTES) * 2) : undefined,
        dataByteLength,
        rawData: hasCalldata ? data : undefined,
    };
}

function isVersioned(transaction: Transaction | VersionedTransaction): transaction is VersionedTransaction {
    return 'version' in transaction;
}

export function summarizeSolanaTransaction(transaction: Transaction | VersionedTransaction): SolanaTransactionSummary {
    const programAddresses: string[] = [];
    let instructionCount = 0;
    let feePayer: string | undefined;
    let rawBase64: string | undefined;

    if (isVersioned(transaction)) {
        const { staticAccountKeys, compiledInstructions } = transaction.message;
        instructionCount = compiledInstructions.length;
        programAddresses.push(
            ...compiledInstructions.map((ix) => staticAccountKeys[ix.programIdIndex]?.toBase58() ?? 'unknown'),
        );
        feePayer = staticAccountKeys[0]?.toBase58();
        rawBase64 = Buffer.from(transaction.serialize()).toString('base64');
    } else {
        instructionCount = transaction.instructions.length;
        programAddresses.push(...transaction.instructions.map((ix) => ix.programId.toBase58()));
        feePayer = (transaction.feePayer ?? transaction.signatures[0]?.publicKey)?.toBase58();

        try {
            rawBase64 = transaction
                .serialize({ requireAllSignatures: false, verifySignatures: false })
                .toString('base64');
        } catch {
            // A legacy transaction without a recent blockhash cannot be serialized; the
            // instruction summary above is still shown.
            rawBase64 = undefined;
        }
    }

    const programs = Array.from(new Set(programAddresses)).map((address) => ({
        address,
        name: SOLANA_PROGRAM_NAMES[address],
    }));

    return { kind: 'solanaTransaction', instructionCount, programs, feePayer, rawBase64 };
}

export function summarizeSolanaMessage(message: Uint8Array): SolanaMessageSummary {
    const text = decodeTextStrict(message);
    return text === null
        ? { kind: 'solanaMessage', text: bytesToHex(message), isHex: true }
        : { kind: 'solanaMessage', text, isHex: false };
}

export function resolveSignRequestOrigin(requestOrigin?: string | null): SignRequestOrigin {
    if (!requestOrigin) return { label: 'Firefly', isFirstParty: true };

    let host = requestOrigin.trim().toLowerCase();
    if (host.includes('://')) {
        try {
            host = new URL(host).hostname;
        } catch {
            // Keep the raw value; it is only displayed.
        }
    }
    const isFirstParty = host === SITE_HOSTNAME || host.endsWith(`.${SITE_HOSTNAME}`);
    return { label: host, isFirstParty };
}

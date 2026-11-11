import { parseJson } from '@dimensiondev/utils/parseJson';
import { EthereumMethodType } from '@dimensiondev/web3/enums';
import { formatEther, hexToString, isHex } from 'viem';

import type { FrameV1, FrameV2 } from '#/types/frame.js';

/**
 * What the host does with an EIP-1193 request coming from a mini app:
 * `allow` forwards it, `confirm` forwards it after the user approved it in a
 * Firefly dialog, `reject` answers with EIP-1193 4200 (unsupported method).
 */
export type MiniAppRpcPolicy = 'allow' | 'confirm' | 'reject';

/** Methods that sign, spend or change wallet state: never forwarded without a Firefly-side confirmation. */
const CONFIRMED_METHODS: ReadonlySet<string> = new Set([
    EthereumMethodType.ETH_SEND_TRANSACTION,
    EthereumMethodType.ETH_SIGN_TRANSACTION,
    EthereumMethodType.ETH_SIGN,
    EthereumMethodType.PERSONAL_SIGN,
    EthereumMethodType.ETH_SIGN_TYPED_DATA_OLD_V1,
    EthereumMethodType.ETH_SIGN_TYPED_DATA_OLD_V3,
    EthereumMethodType.ETH_SIGN_TYPED_DATA,
    EthereumMethodType.WALLET_ADD_ETHEREUM_CHAIN,
    EthereumMethodType.WATCH_ASSET,
    EthereumMethodType.EXT_ETH_WALLET_SEND_CALLS,
]);

/** Account / chain queries, the EIP-5792 polyfill's read side and read-only node calls. */
const ALLOWED_METHODS: ReadonlySet<string> = new Set([
    EthereumMethodType.ETH_REQUEST_ACCOUNTS,
    EthereumMethodType.ETH_ACCOUNTS,
    EthereumMethodType.ETH_CHAIN_ID,
    EthereumMethodType.NET_VERSION,
    EthereumMethodType.WALLET_SWITCH_ETHEREUM_CHAIN,
    EthereumMethodType.EXT_ETH_WALLET_GET_CAPABILITIES,
    EthereumMethodType.EXT_ETH_WALLET_GET_CALLS_STATUS,
    EthereumMethodType.ETH_SEND_RAW_TRANSACTION,
    EthereumMethodType.ETH_CALL,
    EthereumMethodType.ETH_ESTIMATE_GAS,
    EthereumMethodType.ETH_GAS_PRICE,
    EthereumMethodType.ETH_FEE_HISTORY,
    EthereumMethodType.ETH_BLOCK_NUMBER,
    EthereumMethodType.ETH_GET_BALANCE,
    EthereumMethodType.ETH_GET_CODE,
    EthereumMethodType.ETH_GET_STORAGE_AT,
    EthereumMethodType.ETH_GET_PROOF,
    EthereumMethodType.ETH_GET_LOGS,
    EthereumMethodType.ETH_GET_BLOCK_BY_NUMBER,
    EthereumMethodType.ETH_GET_BLOCK_BY_HASH,
    EthereumMethodType.ETH_GET_BLOCK_RECEIPTS,
    EthereumMethodType.ETH_GET_BLOCK_TRANSACTION_COUNT_BY_HASH,
    EthereumMethodType.ETH_GET_BLOCK_TRANSACTION_COUNT_BY_NUMBER,
    EthereumMethodType.ETH_GET_TRANSACTION_BY_HASH,
    EthereumMethodType.ETH_GET_TRANSACTION_BY_BLOCK_HASH_AND_INDEX,
    EthereumMethodType.ETH_GET_TRANSACTION_BY_BLOCK_NUMBER_AND_INDEX,
    EthereumMethodType.ETH_GET_TRANSACTION_RECEIPT,
    EthereumMethodType.ETH_GET_TRANSACTION_COUNT,
    EthereumMethodType.ETH_GET_UNCLE_COUNT_BY_BLOCK_HASH,
    EthereumMethodType.ETH_GET_UNCLE_COUNT_BY_BLOCK_NUMBER,
    EthereumMethodType.ETH_SYNCING,
]);

export function resolveMiniAppRpcPolicy(method: string): MiniAppRpcPolicy {
    if (CONFIRMED_METHODS.has(method)) return 'confirm';
    if (ALLOWED_METHODS.has(method)) return 'allow';
    return 'reject';
}

/** Who is asking, as shown in the confirmation dialog and sent to the wallet as `requestOrigin`. */
export interface MiniAppIdentity {
    name: string;
    origin: string;
    host: string;
}

export function describeMiniApp(frame: FrameV2): MiniAppIdentity {
    const url = new URL(frame.button.action.url);
    return {
        name: frame.x_manifest?.frame.name || frame.button.action.name,
        origin: url.origin,
        host: url.host,
    };
}

/** A Frame V1 `tx` button: the frame's own host asks, not firefly.social. */
export function describeFrameV1(frame: FrameV1): MiniAppIdentity {
    const url = new URL(frame.url);
    return {
        name: frame.title || url.host,
        origin: url.origin,
        host: url.host,
    };
}

export type MiniAppRequestSummary =
    | { kind: 'transaction'; to?: string; value?: string; data?: string; calls?: number }
    | { kind: 'typedData'; primaryType?: string; domainName?: string }
    | { kind: 'message'; text: string }
    | { kind: 'chain'; chainId?: string; chainName?: string }
    | { kind: 'asset'; address?: string; symbol?: string }
    | { kind: 'generic' };

const MESSAGE_PREVIEW_LENGTH = 200;
/** `0x` plus 10 bytes: enough to show the selector and the start of the arguments. */
const DATA_PREVIEW_LENGTH = 22;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string | undefined {
    return typeof value === 'string' ? value : undefined;
}

function truncate(text: string, length: number) {
    return text.length > length ? `${text.slice(0, length)}…` : text;
}

/** Formats a wei amount given as hex, decimal string, number or bigint; falls back to the raw input. */
function formatValue(value: unknown): string | undefined {
    if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'bigint') return undefined;

    try {
        return formatEther(BigInt(value));
    } catch {
        return String(value);
    }
}

function summarizeCall(call: unknown): Extract<MiniAppRequestSummary, { kind: 'transaction' }> {
    if (!isRecord(call)) return { kind: 'transaction' };
    const data = asString(call.data);
    return {
        kind: 'transaction',
        to: asString(call.to),
        value: formatValue(call.value),
        data: data && data !== '0x' ? truncate(data, DATA_PREVIEW_LENGTH) : undefined,
    };
}

/** A personal_sign message arrives as UTF-8 hex or as plain text; either way it is shown as text. */
function decodeMessage(message: unknown): string {
    if (typeof message !== 'string') return '';
    if (!isHex(message)) return truncate(message, MESSAGE_PREVIEW_LENGTH);

    try {
        const text = hexToString(message);
        // Control characters or U+FFFD mean the bytes were not text.
        // eslint-disable-next-line no-control-regex
        if (!/[\u0000-\u0008\u000E-\u001F\uFFFD]/.test(text)) return truncate(text, MESSAGE_PREVIEW_LENGTH);
    } catch {
        // not valid UTF-8: shown as hex below
    }

    return truncate(message, MESSAGE_PREVIEW_LENGTH);
}

function summarizeTypedData(data: unknown): MiniAppRequestSummary {
    const typedData = typeof data === 'string' ? parseJson<unknown>(data) : data;
    if (!isRecord(typedData)) return { kind: 'typedData' };
    const domain = isRecord(typedData.domain) ? typedData.domain : undefined;
    return {
        kind: 'typedData',
        primaryType: asString(typedData.primaryType),
        domainName: domain ? asString(domain.name) : undefined,
    };
}

/**
 * Reduces the request to what the confirmation dialog shows. Everything here is
 * mini-app controlled input, so shapes are checked rather than trusted.
 */
export function summarizeMiniAppRequest(method: string, params: unknown): MiniAppRequestSummary {
    const list = Array.isArray(params) ? params : [];

    switch (method) {
        case EthereumMethodType.ETH_SEND_TRANSACTION:
        case EthereumMethodType.ETH_SIGN_TRANSACTION:
            return summarizeCall(list[0]);
        case EthereumMethodType.EXT_ETH_WALLET_SEND_CALLS: {
            const calls = isRecord(list[0]) && Array.isArray(list[0].calls) ? list[0].calls : [];
            return { ...summarizeCall(calls[0]), calls: calls.length };
        }
        case EthereumMethodType.PERSONAL_SIGN:
            return { kind: 'message', text: decodeMessage(list[0]) };
        case EthereumMethodType.ETH_SIGN:
            return { kind: 'message', text: decodeMessage(list[1]) };
        case EthereumMethodType.ETH_SIGN_TYPED_DATA_OLD_V1:
            return { kind: 'typedData' };
        case EthereumMethodType.ETH_SIGN_TYPED_DATA_OLD_V3:
        case EthereumMethodType.ETH_SIGN_TYPED_DATA:
            return summarizeTypedData(list[1]);
        case EthereumMethodType.WALLET_ADD_ETHEREUM_CHAIN: {
            const chain = isRecord(list[0]) ? list[0] : {};
            return { kind: 'chain', chainId: asString(chain.chainId), chainName: asString(chain.chainName) };
        }
        case EthereumMethodType.WATCH_ASSET: {
            // EIP-747 takes an object parameter; some callers wrap it in an array.
            const asset = isRecord(params) ? params : isRecord(list[0]) ? list[0] : {};
            const options = isRecord(asset.options) ? asset.options : {};
            return { kind: 'asset', address: asString(options.address), symbol: asString(options.symbol) };
        }
        default:
            return { kind: 'generic' };
    }
}

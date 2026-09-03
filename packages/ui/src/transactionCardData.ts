const TX_HASH = /^0x[a-fA-F0-9]{64}$/;

export interface TransactionCardTarget {
    chainId: number;
    hash: string;
}

/**
 * Parse a `@firefly/transaction-card` payload into a lookup target. Identity
 * only — a bad chain id or a value that is not a 0x tx hash → null, so the
 * client renders nothing rather than a broken card.
 */
export function parseTransactionCardPayload(payload: Record<string, unknown>): TransactionCardTarget | null {
    const { chain_id: chainId, hash } = payload;
    if (typeof chainId !== 'number' || !Number.isInteger(chainId) || chainId < 1) return null;
    if (typeof hash !== 'string' || !TX_HASH.test(hash)) return null;
    return { chainId, hash };
}

export type TransactionStatus = 'success' | 'failed' | 'pending';

export interface TransactionCardToken {
    symbol: string;
    logo?: string;
    /** Formatted UI amount, e.g. "1,276.31". */
    amount: string;
    amountUsd?: number;
}

export interface TransactionCardData {
    fromToken: TransactionCardToken;
    toToken: TransactionCardToken;
    dexName?: string;
    dexLogo?: string;
    /** Block time, ms epoch. */
    timestamp?: number;
    status: TransactionStatus;
    /** firefly.social transaction detail page. */
    href: string;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function unwrapFireflyData(body: unknown): unknown {
    if (!isPlainObject(body)) return body;
    if ('data' in body) return body.data;
    return body;
}

function toStr(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function toNumber(value: unknown): number | undefined {
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value === 'string' && value.trim() !== '') {
        const n = Number(value);
        return Number.isFinite(n) ? n : undefined;
    }
    return undefined;
}

/** A decimal amount string → a readable UI string (commas, magnitude-aware precision). */
export function formatTokenAmount(value: unknown): string {
    const n = toNumber(value);
    if (n === undefined) return '0';
    if (n === 0) return '0';
    const abs = Math.abs(n);
    const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : abs >= 0.0001 ? 6 : 8;
    const formatted = n.toLocaleString('en-US', { maximumFractionDigits: digits });
    return formatted.includes('.') ? formatted.replace(/0+$/, '').replace(/\.$/, '') : formatted;
}

function resolveStatus(raw: unknown): TransactionStatus {
    const value = toStr(raw).toLowerCase();
    if (value === 'success' || value === 'confirmed' || value === '1') return 'success';
    if (value === 'failed' || value === 'fail' || value === 'reverted' || value === '0') return 'failed';
    return 'pending';
}

function parseToken(raw: unknown): TransactionCardToken | null {
    if (!isPlainObject(raw)) return null;
    const symbol = toStr(raw.symbol) || toStr(raw.name);
    if (!symbol) return null;
    return {
        symbol: symbol.toUpperCase(),
        logo: toStr(raw.logo) || undefined,
        amount: formatTokenAmount(raw.amount_num ?? raw.amount ?? raw.uiAmount),
        amountUsd: toNumber(raw.amount_usd),
    };
}

function toTimestamp(value: unknown): number | undefined {
    const n = toNumber(value);
    if (n === undefined) return undefined;
    return n < 1e12 ? n * 1000 : n;
}

/** Map `/v1/swap/detail` (`data[0]`) onto the compact card shape. */
export function parseSwapDetail(
    raw: unknown,
    chainId: number,
    hash: string,
    siteUrl: string,
): TransactionCardData | null {
    const data = unwrapFireflyData(raw);
    const swap = Array.isArray(data) ? data.find(isPlainObject) : isPlainObject(data) ? data : undefined;
    if (!swap) return null;

    const fromToken = parseToken(swap.from_token);
    const toToken = parseToken(swap.to_token);
    if (!fromToken || !toToken) return null;

    return {
        fromToken,
        toToken,
        dexName: toStr(swap.dex_name) || undefined,
        dexLogo: toStr(swap.dex_logo) || undefined,
        timestamp: toTimestamp(swap.timestamp),
        status: resolveStatus(swap.tx_status),
        href: `${siteUrl}/tx/${chainId}/${encodeURIComponent(hash)}`,
    };
}

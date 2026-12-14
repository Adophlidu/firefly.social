const ADDRESS = /^0x[a-fA-F0-9]{40}$/;

export type PredictionTraderPlatform = 'polymarket';

export interface PredictionTraderTarget {
    platform: PredictionTraderPlatform;
    address: string;
}

/**
 * Parse a `@firefly/prediction-trader` payload into a lookup target. Identity
 * only — a bad platform or a malformed address → null, so the client renders
 * nothing rather than a broken card.
 */
export function parsePredictionTraderPayload(payload: Record<string, unknown>): PredictionTraderTarget | null {
    const { platform, address } = payload;
    if (platform !== 'polymarket') return null;
    if (typeof address !== 'string' || !ADDRESS.test(address)) return null;
    return { platform, address };
}

export interface PredictionTraderCardData {
    platform: PredictionTraderPlatform;
    name: string;
    avatar?: string;
    /** Wallet / proxy address shown under the name. */
    address: string;
    /** All-time realised + unrealised PnL, USD. */
    pnlUsd?: number;
    /** PnL as a fraction of cost basis (0.18 = +18%). Polymarket only. */
    pnlRate?: number;
    /** Win rate, 0–100. Polymarket only. */
    winRatePercent?: number;
    /** Positions traded. Polymarket only. */
    positionsTraded?: number;
    /** firefly.social trader profile page. */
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

function toNumber(value: unknown): number | undefined {
    if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
    if (typeof value === 'string' && value.trim() !== '') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
}

function toStr(value: unknown): string {
    return typeof value === 'string' ? value : '';
}

function shortAddress(address: string): string {
    return ADDRESS.test(address) ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

// Polymarket names users who never picked a username `<wallet>-<timestamp>`.
function isPolymarketPlaceholderName(name: string, wallets: string[]): boolean {
    const lower = name.toLowerCase();
    return wallets.some((wallet) => !!wallet && lower.startsWith(`${wallet.toLowerCase()}-`));
}

/** Map `/v1/polymarket/profile/info` onto the compact card shape. */
export function parsePolymarketTrader(raw: unknown, address: string, siteUrl: string): PredictionTraderCardData | null {
    const data = unwrapFireflyData(raw);
    if (!isPlainObject(data)) return null;

    const wallet = toStr(data.wallet) || toStr(data.proxy) || address;
    const platformName = toStr(data.platform_name);
    const isPlaceholder = isPolymarketPlaceholderName(platformName, [wallet, toStr(data.proxy), address]);
    const name = (isPlaceholder ? '' : platformName) || shortAddress(wallet);
    const winRate = toNumber(data.win_rate);

    return {
        platform: 'polymarket',
        name,
        avatar: toStr(data.platform_avatar) || undefined,
        address: shortAddress(wallet),
        pnlUsd: toNumber(data.pnl),
        pnlRate: toNumber(data.pnl_rate),
        winRatePercent: winRate !== undefined ? Math.round(winRate * 1000) / 10 : undefined,
        positionsTraded: toNumber(data.position_traded),
        href: `${siteUrl}/polymarket/profile/${encodeURIComponent(address)}`,
    };
}

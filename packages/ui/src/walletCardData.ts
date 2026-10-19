const EVM_ADDRESS = /^0x[a-fA-F0-9]{40}$/;
const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export type WalletChainKind = 'evm' | 'solana';

export interface WalletCardTarget {
    address: string;
    kind: WalletChainKind;
}

/**
 * Parse a `@firefly/wallet-card` payload into a lookup target. Identity only —
 * a value that is neither a 0x EVM address nor a base58 Solana address → null,
 * so the client renders nothing rather than a broken card.
 */
export function parseWalletCardPayload(payload: Record<string, unknown>): WalletCardTarget | null {
    const { address } = payload;
    if (typeof address !== 'string') return null;
    if (EVM_ADDRESS.test(address)) return { address, kind: 'evm' };
    if (!address.startsWith('0x') && SOLANA_ADDRESS.test(address)) return { address, kind: 'solana' };
    return null;
}

/** Social platforms a wallet can be linked to, in display order. */
export const WALLET_CONNECTION_PLATFORMS = ['twitter', 'farcaster', 'lens', 'bsky'] as const;
export type WalletConnectionPlatform = (typeof WALLET_CONNECTION_PLATFORMS)[number];

export interface WalletCardData {
    name: string;
    avatar?: string;
    /** Shortened address for display. */
    address: string;
    /** Total portfolio value in USD, when available. */
    netWorthUsd?: number;
    /** Linked social platforms, in `WALLET_CONNECTION_PLATFORMS` order. */
    connections: WalletConnectionPlatform[];
    /** firefly.social wallet profile page. */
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

function toArray(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function firstNonEmpty(...values: Array<string | undefined>): string | undefined {
    for (const value of values) {
        if (value) return value;
    }

    return undefined;
}

export function shortAddress(address: string): string {
    if (EVM_ADDRESS.test(address)) return `${address.slice(0, 6)}…${address.slice(-4)}`;
    if (SOLANA_ADDRESS.test(address)) return `${address.slice(0, 4)}…${address.slice(-4)}`;
    return address;
}

/** Read `total_assets.usd_value` from the portfolio summary response. */
export function toNetWorth(raw: unknown): number | undefined {
    const source = isPlainObject(raw) && isPlainObject(raw.data) ? raw.data : raw;
    const value =
        isPlainObject(source) && isPlainObject(source.total_assets) ? source.total_assets.usd_value : undefined;
    const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN;
    return Number.isFinite(n) && n > 0 ? n : undefined;
}

/** Map `/v2/wallet/profileinfo` onto the compact card shape. */
export function parseWalletProfileInfo(raw: unknown, address: string, siteUrl: string): WalletCardData | null {
    const data = unwrapFireflyData(raw);
    if (!isPlainObject(data)) return null;

    const account = isPlainObject(data.account) ? data.account : {};
    const wallets = toArray(data.walletProfiles).filter(isPlainObject);
    const firstWallet = wallets[0] ?? {};
    const ensList = toArray(firstWallet.ens).filter((x): x is string => typeof x === 'string');

    const name =
        firstNonEmpty(toStr(account.displayName), toStr(firstWallet.primary_ens), ensList[0]) ?? shortAddress(address);

    const farcaster = toArray(data.farcasterProfiles).filter(isPlainObject)[0];
    const twitter = toArray(data.twitterProfiles).filter(isPlainObject)[0];

    const avatar = firstNonEmpty(
        toStr(account.avatar),
        isPlainObject(farcaster?.avatar) ? toStr(farcaster.avatar.url) : toStr(farcaster?.avatar),
        toStr(twitter?.profile_image_url) || toStr(twitter?.avatar),
        toStr(firstWallet.avatar),
    );

    const connections: WalletConnectionPlatform[] = [];
    if (toArray(data.twitterProfiles).length) connections.push('twitter');
    if (toArray(data.farcasterProfiles).length) connections.push('farcaster');
    if (toArray(data.lensProfilesV3).length || toArray(data.lensV2Profiles).length || toArray(data.lensProfiles).length)
        connections.push('lens');
    if (toArray(data.bskyProfiles).length) connections.push('bsky');

    return {
        name,
        avatar,
        address: shortAddress(address),
        connections,
        href: `${siteUrl}/profile/wallet/${encodeURIComponent(address)}`,
    };
}

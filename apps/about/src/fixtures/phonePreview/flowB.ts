/**
 * Flow B — Trades Discovery (docs/FLOWS.md).
 * See swap activity from followed users; quick-buy from a trade card.
 */
import { PROFILES } from '#/fixtures/phonePreview/profiles.js';
import type { Author, SubTab, TopTab } from '#/fixtures/phonePreview/shared.js';

export interface TradeToken {
    symbol: string;
    name: string;
    /** Signed: negative = sold, positive = bought. */
    amount: number;
    usd: number;
    /** Fallback color (used while the icon loads / if it fails). */
    color: string;
    /** Real token logo URL; falls back to the brand mark or color disc. */
    iconUrl?: string;
}

/** DexScreener token-image CDN — covers ERC-20s and memecoins by contract. */
const dex = (chain: string, address: string) => `https://dd.dexscreener.com/ds-data/tokens/${chain}/${address}.png`;

const ICONS = {
    clanker: dex('base', '0x1bc0c42215582d5A085795f4baDbaC3ff36d1Bcb'),
    degen: dex('base', '0x4ed4E862860beD51a9570b96d89aF5E1B0Efefed'),
    usdc: dex('ethereum', '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48'),
    weth: dex('ethereum', '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2'),
    doge: 'https://cryptologos.cc/logos/dogecoin-doge-logo.svg',
};

export interface Trade {
    caption?: string;
    id: string;
    author: Author;
    timestamp: string;
    venue: string;
    sold: TradeToken;
    bought: TradeToken;
}

export interface FlowB {
    activeTopTab: TopTab;
    activeSubTab: SubTab;
    trades: Trade[];
}

export const FLOW_B: FlowB = {
    activeTopTab: 'Following',
    activeSubTab: 'Swap',
    trades: [
        {
            id: 't1',
            caption: 'Rotated a little ETH into DOGE before bed. Such conviction. Much wow.',
            author: PROFILES.dexter,
            timestamp: '8m',
            venue: 'Rainbow',
            sold: {
                symbol: 'ETH',
                name: 'Ethereum',
                amount: -0.112169,
                usd: 262.85,
                color: '#627eea',
                iconUrl: ICONS.weth,
            },
            bought: {
                symbol: 'DOGE',
                name: 'Dogecoin',
                amount: 4206.9,
                usd: 262.85,
                color: '#c2a633',
                iconUrl: ICONS.doge,
            },
        },
        {
            id: 't2',
            author: PROFILES.vega,
            timestamp: '3d',
            venue: '0x057c…05ef',
            sold: {
                symbol: 'DEGEN',
                name: 'Degen',
                amount: -17300,
                usd: 1449.62,
                color: '#a36efd',
                iconUrl: ICONS.degen,
            },
            bought: {
                symbol: 'USDC',
                name: 'USD Coin',
                amount: 1448.86,
                usd: 1448.86,
                color: '#2775ca',
                iconUrl: ICONS.usdc,
            },
        },
        {
            id: 't3',
            author: PROFILES.blaze,
            timestamp: '4d',
            venue: '0x9473…d2a7',
            sold: {
                symbol: 'WETH',
                name: 'Wrapped Ether',
                amount: -0.05,
                usd: 120.0,
                color: '#627eea',
                iconUrl: ICONS.weth,
            },
            bought: {
                symbol: 'USDC',
                name: 'USD Coin',
                amount: 119.5,
                usd: 119.5,
                color: '#2775ca',
                iconUrl: ICONS.usdc,
            },
        },
        {
            id: 't4',
            author: PROFILES.koda,
            timestamp: '4d',
            venue: 'Rainbow',
            sold: {
                symbol: 'USDC',
                name: 'USD Coin',
                amount: -540.0,
                usd: 540.0,
                color: '#2775ca',
                iconUrl: ICONS.usdc,
            },
            bought: {
                symbol: 'DEGEN',
                name: 'Degen',
                amount: 6320,
                usd: 538.2,
                color: '#a36efd',
                iconUrl: ICONS.degen,
            },
        },
        {
            id: 't5',
            author: PROFILES.sage,
            timestamp: '5d',
            venue: '0x1f4a…9c2b',
            sold: { symbol: 'ETH', name: 'Ethereum', amount: -0.35, usd: 820.0, color: '#627eea' },
            bought: {
                symbol: 'CLANKER',
                name: 'tokenbot',
                amount: 27.4,
                usd: 818.4,
                color: '#6366f1',
                iconUrl: ICONS.clanker,
            },
        },
    ],
};

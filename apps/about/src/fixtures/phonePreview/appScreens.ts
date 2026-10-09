/**
 * Mock data for the simple bottom-nav screens: Search and Wallet
 * (docs/FLOWS.md "Global App Shell").
 */
import { PROFILES } from '#/fixtures/phonePreview/profiles.js';

export const SEARCH_FIXTURE = {
    placeholder: 'Search people, tokens, markets…',
    trending: [
        { kind: 'person' as const, profile: PROFILES.luna },
        { kind: 'person' as const, profile: PROFILES.dexter },
        { kind: 'person' as const, profile: PROFILES.sage },
        { kind: 'market' as const, label: 'Will ETH hit $3K?' },
        { kind: 'market' as const, label: 'US invade Iran before 2027?' },
    ],
};

export const WALLET_FIXTURE = {
    totalUsd: 4287.52,
    tokens: [
        { symbol: 'ETH', name: 'Ethereum', balance: 1.24, usd: 2941.0, color: '#627eea' },
        { symbol: 'USDC', name: 'USD Coin', balance: 1346.52, usd: 1346.52, color: '#2775ca' },
    ],
};

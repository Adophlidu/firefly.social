import type { WatchType } from '@dimensiondev/enums';
import type { Address } from 'viem';

/** Why a holder is already connected to the viewer, as reported by `/v1/token/holder`. */
export interface TokenHolderFollowingSource {
    id?: string;
    handle?: string;
    name?: string;
    type: WatchType;
    socialId?: string;
    walletAddress?: Address;
}

/** Where the holder's display info comes from, as reported by the backend. */
export type TokenHolderPlatform = 'firefly' | 'twitter' | 'farcaster' | 'lens' | 'evm' | 'solana';

/** Display info attached to a holder row (note the backend's `owerDisplayInfo` spelling). */
export interface TokenHolderDisplayInfo {
    handle: string;
    name: string;
    platformId: string;
    avatarUrl: string;
    ensHandle?: string;
    platform: TokenHolderPlatform;
}

export interface TokenHolderItem {
    rank: number;
    owner: string;
    address: string;
    amount: string;
    /** Percentage of total supply in percent units, e.g. `"2.53"` = 2.53%. */
    percentage: string;
    /** USD value of the holding, e.g. `"246900"`. */
    value: string;
    label?: string;
    owerDisplayInfo?: TokenHolderDisplayInfo;
    followingSources?: TokenHolderFollowingSource[];
}

export interface EvmHoldersDistribution {
    top_10: string;
    '11_30': string;
    '31_50': string;
    rest: string;
}

export interface SolHoldersDistribution {
    top_10: string;
    '11_20': string;
    '21_40': string;
    rest: string;
}

/** `GET /v1/token/holder` — `null` when the backend has no data for the token. */
export interface TokenHoldersResponse {
    holders_count: number;
    evm_holders_distribution: EvmHoldersDistribution;
    sol_holders_distribution: SolHoldersDistribution;
    list: TokenHolderItem[];
}

/** Payload item for `POST /v1/token/user/hide`. */
export interface HiddenTokenSubmitItem {
    coin_id: string;
    chain_id: number;
    address: string;
    name: string;
    symbol: string;
}

/** Payload item for `POST /v1/token/user/unhide`. */
export interface UnhideTokenSubmitItem {
    coin_id: string;
    chain_id: number;
    address: string;
}

/** `GET /v1/token/user/hide/list` — cursor is the next page number, `null` on the last page. */
export interface HiddenTokenListResponse {
    cursor: string | null;
    list: Array<{
        chain_id: number;
        address: string;
        logo?: string;
        symbol?: string;
        name?: string;
        source?: string;
        price?: string;
        market_cap_usd?: string;
        decimal?: number;
        timestamp?: number;
        price_change_24h?: string;
    }>;
}

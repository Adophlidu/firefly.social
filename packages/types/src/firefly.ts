import type {
    FireflyPlatform,
    NetworkType,
    RelatedWalletSource,
    SocialSourceInURL,
    Source,
    WalletProfileDataSource,
} from '@dimensiondev/enums';

/** Same shape as viem's `Address`; spelled out so this package stays free of runtime dependencies. */
type Address = `0x${string}`;

export interface Response<T> {
    code: number;
    data?: T;
    error?: string[];
}

export type PlatformIdentityKey =
    | 'twitterId'
    | 'twitterHandle'
    | 'walletAddress'
    | 'lensHandle'
    | 'farcasterUsername'
    | 'fid'
    | 'lensProfileId'
    | 'ens'
    | 'solanaAddress'
    | 'bskyDid'
    | 'bskyHandle'
    | 'uid';

export interface VerifiedSource {
    source: RelatedWalletSource;
    provider: string;
    verifiedText: string;
}

export interface WalletProfileIdentity {
    handle: string;
    id: string;
    owner_address: string;
    expire_time?: number;
    is_primary?: boolean;
}

export interface WalletProfile {
    address: Address;
    ens?: string[];
    blockchain: NetworkType;
    is_connected: boolean;
    verifiedSources: VerifiedSource[];
    avatar?: string;
    primary_ens?: string | null;
    blocked?: boolean;
    hacked?: boolean;
    isDefault?: boolean;
    dataSource?: WalletProfileDataSource;
    baseEth?: WalletProfileIdentity[];
    sns?: WalletProfileIdentity[];
    seekerId?: WalletProfileIdentity[];
}

export interface WalletProfiles {
    walletProfiles: WalletProfile[];
    solanaWalletProfiles: WalletProfile[];
    lensProfilesV3: LensV3Profile[];
    farcasterProfiles: FarcasterProfile[];
    twitterProfiles: TwitterProfile[];
    fireflyAccountId?: string;
    bskyProfiles: BskyProfile[];
    account?: FireflyAccountProfile;
    /** Lens accounts Firefly created for this Firefly account (ADR 0003); absent from older responses. */
    fireflyLens?: LensV3Profile[];
}

export type WalletProfileResponse = Response<WalletProfiles | null>;

export interface FireflyIdentity {
    id: string;
    source: Source;
}

export interface FireflyProfile {
    identity: FireflyIdentity;
    displayName: string;
    handle: string;
    isDefault?: boolean;
    __origin__: WalletProfile | LensV3Profile | FarcasterProfile | TwitterProfile | BskyProfile | null;
}

export interface FireflyAccountProfile {
    displayName: string | null;
    avatar: string | null;
    uid: string;
}

export interface LensV3Profile {
    id: string;
    ownedBy: string;
    nameSpace: string;
    localName: string;
    fullHandle: string;
    isDefault?: boolean;
}

export interface FarcasterProfile {
    avatar: {
        url: string;
        verified: boolean;
    };
    bio: string;
    followerCount: number;
    followingCount: number;
    fid: number;
    username: string;
    display_name: string;
    isPowerUser: boolean;
    isProUser?: boolean;
    raw_data: string;
    signer_address: string;
    addresses: string[];
    id: number;
    isDefault?: boolean;
    following?: boolean;
    followedBy?: boolean;
}

export interface TwitterProfile {
    twitter_id: string;
    handle: string;
    source: string;
    provider: string;
    isDefault?: boolean;
}

export interface BskyProfile {
    did: string;
    handle?: string;
    isDefault?: boolean;
}

export interface Profile {
    platform_id: string;
    platform: FireflyPlatform;
    handle: string;
    name: string;
    hit: boolean;
    score: number;
    avatar?: string;
    owner?: string;
    primary?: boolean;
    // wallet profile
    resolved_address?: string;
    primary_address?: string;
    registrant?: string;
    wrapped_owner?: string;
    owner_address?: string;
    // related social profiles
    related_profiles?: Profile[];
    special?: boolean;
    // firefly account uid
    uid?: string;
}

export type SearchProfileListItem = Record<
    SocialSourceInURL | 'eth' | 'solana' | 'ens' | 'account' | 'base.eth' | 'sns' | 'skr',
    Profile[] | null
>;

export type SearchProfileResponse = Response<{
    list?: SearchProfileListItem[];
    cursor: number;
    size: number;
}>;

export interface TokenAsset {
    chainIndex: string;
    name: string;
    symbol: string;
    decimals: string;
    tokenLogoUrl: string;
    tokenAddress: string;
    address: string;
    balance: string;
    tokenPrice: string;
    /** 24h price change in percent units ("1.67" is +1.67%); empty when the backend has no quote. */
    tokenPriceChange24h?: string;
    tokenType: string;
    isRiskToken: boolean;
    /** Tokenized US stock (RWA); the wallet lists these under Stocks instead of Crypto. */
    isStockToken?: boolean;
    hide?: boolean;
}

export interface GeoblockCountryItem {
    country_code: string;
    country_name: string;
}

export interface GeoblockItem {
    blocked: boolean;
    type: 'bets' | 'swap' | 'perps';
    block_country_list: GeoblockCountryItem[];
}

export interface GeoblockResponse {
    ip: string;
    country: string;
    city: string;
    region: string;
    items: GeoblockItem[];
}

export type GeoblockResponseWrapper = Response<GeoblockResponse>;

export interface PolymarketOrderBookData {
    market: string;
    asset_id: string;
    timestamp: string;
    hash: string;
    bids: Array<{
        price: string;
        size: string;
    }>;
    asks: Array<{
        price: string;
        size: string;
    }>;
    min_order_size: string;
    tick_size: string;
    neg_risk: boolean;
}

export interface PolymarketProfileBalance {
    wallet: string;
    balance: number; // total balance
    cash_balance: number; // available balance for trading
    position_balance: number; // position value
}

export type PolymarketV2PositionSortBy = 'CURRENT' | 'TIMESTAMP' | 'REALIZEDPNL' | 'AVGPRICE' | 'TITLE';

export type PolymarketV2PositionSortDirection = 'ASC' | 'DESC';

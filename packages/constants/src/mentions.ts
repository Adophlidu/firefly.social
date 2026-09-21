import { FireflyPlatform } from '@dimensiondev/enums';

/** The official accounts that share copy mentions, one per platform. Shared by web and hotpot. */
export interface OfficialProfile {
    platform_id: string;
    platform: FireflyPlatform;
    handle: string;
    name: string;
    hit: boolean;
    score: number;
}

export const FIREFLY_TWITTER_PROFILE: OfficialProfile = {
    platform_id: '1583361564479889408',
    platform: FireflyPlatform.Twitter,
    handle: 'thefireflyapp',
    name: 'thefireflyapp',
    hit: true,
    score: 0,
};

export const FIREFLY_FARCASTER_PROFILE: OfficialProfile = {
    platform_id: '16823',
    platform: FireflyPlatform.Farcaster,
    handle: 'fireflyapp',
    name: 'Firefly App',
    hit: true,
    score: 0,
};

export const FIREFLY_LENS_PROFILE: OfficialProfile = {
    platform_id: '0x01b000',
    platform: FireflyPlatform.Lens,
    handle: 'fireflyapp',
    name: 'fireflyapp',
    hit: true,
    score: 0,
};

export const FIREFLY_BSKY_PROFILE: OfficialProfile = {
    platform_id: 'did:plc:i6lchnoqz37rdwxg4mipfgq5',
    platform: FireflyPlatform.Bsky,
    handle: 'fireflyapp.bsky.social',
    name: 'fireflyapp',
    hit: true,
    score: 0,
};

// Orb has no Bluesky account. Only its X profile is a `hit`: readChars falls back to the `hit` handle
// on a platform without a profile, and `orb_club` is the one to use there.
export const ORB_TWITTER_PROFILE: OfficialProfile = {
    platform_id: '1520434126725074945',
    platform: FireflyPlatform.Twitter,
    handle: 'orb_club',
    name: 'orb_club',
    hit: true,
    score: 0,
};

export const ORB_FARCASTER_PROFILE: OfficialProfile = {
    platform_id: '1453001',
    platform: FireflyPlatform.Farcaster,
    handle: 'orbclub',
    name: 'orb',
    hit: false,
    score: 0,
};

// TODO: this is the `lens/orb_club` account; Orb's own is `lens/orb`, whose address is still needed.
export const ORB_LENS_PROFILE: OfficialProfile = {
    platform_id: '0xe34a5148182cce410a062111f43db240768811db',
    platform: FireflyPlatform.Lens,
    handle: 'orb_club',
    name: 'orb',
    hit: false,
    score: 0,
};

export const MASK_TWITTER_PROFILE: OfficialProfile = {
    platform_id: '1113516753307426816',
    platform: FireflyPlatform.Twitter,
    handle: 'masknetwork',
    name: 'masknetwork',
    hit: true,
    score: 0,
};

export const MASK_FARCASTER_PROFILE: OfficialProfile = {
    platform_id: '352311',
    platform: FireflyPlatform.Farcaster,
    handle: 'masknetwork',
    name: 'Mask Network',
    hit: true,
    score: 0,
};

export const MASK_LENS_PROFILE: OfficialProfile = {
    platform_id: '0x241833bd201bfcbbbad322b72d2dde8f17b29600',
    platform: FireflyPlatform.Lens,
    handle: 'masknetwork',
    name: 'masknetwork',
    hit: true,
    score: 0,
};

// Lens's own account on Lens (`lens/lens`) is still missing: it needs its address.
export const LENS_TWITTER_PROFILE: OfficialProfile = {
    platform_id: '1478109975406858245',
    platform: FireflyPlatform.Twitter,
    handle: 'LC',
    name: 'LC',
    hit: true,
    score: 0,
};

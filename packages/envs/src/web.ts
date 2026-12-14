import type { NODE_ENV, RequestedLoginSource, SocialSource } from '@dimensiondev/enums';
import { NODE_ENV as NodeEnv, Source, STATUS, VERCEL_ENV } from '@dimensiondev/enums';
import { z } from 'zod/v3';

const InternalEnvSchema = z.object({
    TWITTER_CLIENT_ID: z.string(),
    TWITTER_CLIENT_SECRET: z.string(),

    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),

    APPLE_CLIENT_ID: z.string(),
    APPLE_CLIENT_SECRET: z.string(),

    NEXTAUTH_SECRET: z.string(),

    SESSION_CIPHER_KEY: z.string(),
    SESSION_CIPHER_IV: z.string(),

    /** Base64 PKCS#8 P-256 key that opens recovery phrases sealed by the browser. */
    RECOVERY_PHRASE_PRIVATE_KEY: z.string(),

    FARCASTER_SIGNER_FID: z.string(),
    FARCASTER_SIGNER_MNEMONIC: z.string(),

    FIREFLY_JWT_SECRET: z.string(),

    ORB_API_KEY: z.string(),

    // Orb's Supabase project (payment-request / interactive-action lookups). Orb's public `anon`
    // key and project URL — provided via env (Vercel / .env.local).
    ORB_SUPABASE_URL: z.string(),
    ORB_SUPABASE_ANON_KEY: z.string(),

    X_WEBHOOK_ID: z.string().optional(),
    X_WEBHOOK_RECEIVER_API_KEY: z.string().optional(),

    FIREFLY_EXCEPTION_TRACKER_API_KEY: z.string().optional(),

    /** Test-backend access key; server-side requests send it and the proxy checks visitors against it. */
    FIREFLY_DEV_KEY: z.string().optional(),

    /**
     * Mnemonic of unfunded wallets whose Polymarket CLOB credentials are handed to browsers so they
     * can authenticate PolyBolt price channels. Never fund these wallets: the credentials are public.
     */
    POLYBOLT_MNEMONIC: z.string().optional(),
    /** How many wallets (address indexes 0..n-1) of POLYBOLT_MNEMONIC to spread viewers across. */
    POLYBOLT_WALLET_COUNT: z.coerce.number().int().min(1).max(20).optional(),
});

function parseEnv<T extends z.ZodTypeAny>(schema: T, value: unknown): z.infer<T> {
    const result = schema.safeParse(value);
    if (result.success) return result.data;

    // ZodError.message is getter-only; Next's dev logger mutates message while reporting errors.
    const issues = result.error.issues
        .map(({ path, message }) => `${path.length > 0 ? path.join('.') : '(root)'}: ${message}`)
        .join('\n');
    throw new Error(`Invalid environment variables:\n${issues}`, { cause: result.error });
}

const ExternalEnvSchema = z.object({
    NEXT_PUBLIC_VERCEL_ENV: z.nativeEnum(VERCEL_ENV).default(VERCEL_ENV.Development),

    // urls
    NEXT_PUBLIC_SITE_URL: z.string().default('https://firefly.social'),

    // features
    /** Master switch for the first-session activation guide (right-rail card, signup seeding and events). */
    NEXT_PUBLIC_ACTIVATION_GUIDE: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_ACTIVITY_PARTICLE: z.nativeEnum(STATUS).default(STATUS.Disabled),
    /** Web3 Calendar card in the Discover right sidebar. */
    NEXT_PUBLIC_CALENDAR: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_CHAT: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_COMPOSE_GIF: z.nativeEnum(STATUS).default(STATUS.Enabled),
    /** Hidden on firefly.social production unless explicitly enabled. */
    NEXT_PUBLIC_DM: z
        .nativeEnum(STATUS)
        .default(process.env.NEXT_PUBLIC_VERCEL_ENV === VERCEL_ENV.Production ? STATUS.Disabled : STATUS.Enabled),
    /** Reserved Group Chat slot in the global Floating Dock. */
    NEXT_PUBLIC_GROUP_CHAT: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_FIREFLY_DEV_API: z.nativeEnum(STATUS).default(STATUS.Disabled),
    /** Debug mode for the test backend: visitors enter FIREFLY_DEV_KEY before any page loads. */
    NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE: z.nativeEnum(STATUS).default(STATUS.Disabled),
    /** Master switch for the JWT v3 auth. Disable to fall back to legacy v1 tokens only. */
    NEXT_PUBLIC_FIREFLY_JWT_V3: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_IFRAME_BRIDGE: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_FORCE_SIGNUP: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_FRAME_V1: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_FRAME_V2: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_FRAME: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_SNAP: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_NITTER: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_KOO_SOCIAL: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_OPENGRAPH: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_POLL: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_POST_BY_ANONYMOUS: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_POST_TRANSLATE: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_PIN_CODE: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_SCHEDULE_POST: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_SHORT_LINK: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_SOLANA_DEV: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_TELEMETRY: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_THIRD_PARTY_AUTH: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_TIPS: z.nativeEnum(STATUS).default(STATUS.Enabled),
    /** Master switch for the LTP-1 trading-page comments (perps + token Comments tabs). */
    NEXT_PUBLIC_TRADING_COMMENTS: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_WALLET_MIX: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_WORLD_CUP: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_LENS_SIGNUP: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_FARCASTER_SIGNUP: z.nativeEnum(STATUS).default(STATUS.Disabled),
    NEXT_PUBLIC_FARCASTER_RECOVERY_PHRASE: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_X_WEBHOOK_RECEIVER_IDS: z.string().optional(), // comma separated client ids: id1,id2,...
    NEXT_PUBLIC_PERPS_FEATURES: z.nativeEnum(STATUS).default(STATUS.Enabled),
    NEXT_PUBLIC_CARDS_FEATURES: z.nativeEnum(STATUS).default(STATUS.Disabled),
    /** Renaiss network every `/v1/renaiss/*` request targets: `mainnet` (BSC 56) or `testnet` (BSC Chapel 97). */
    NEXT_PUBLIC_RENAISS_NETWORK: z.enum(['mainnet', 'testnet']).default('mainnet'),

    // app url scheme
    NEXT_PUBLIC_FIREFLY_DOWNLOAD_LINK: z.string().default('https://5euxu.app.link/PHvNiyVemIb'),

    // w3m
    NEXT_PUBLIC_W3M_PROJECT_ID: z.string().default('invalid_w3m_project_id'),

    // firebase
    NEXT_PUBLIC_FIREBASE_API_KEY: z.string().optional(),
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().optional(),
    NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().optional(),
    NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: z.string().optional(),
    NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: z.string().optional(),
    NEXT_PUBLIC_FIREBASE_APP_ID: z.string().optional(),
    NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: z.string().optional(),
    NEXT_PUBLIC_FIREBASE_VAPID_KEY: z.string().optional(),

    // lens
    NEXT_PUBLIC_LENS_APP_ADDRESS: z.string().optional(),

    // passcode
    NEXT_PUBLIC_PASSCODE_PUBLIC_KEY: z.string().default('invalid_passcode_public_key'),
    NEXT_PUBLIC_PASSCODE_PUBLIC_KEY_STAGING: z.string().default('invalid_passcode_public_key_staging'),
    NEXT_PUBLIC_PASSCODE_IV: z.string().default('invalid_passcode_iv'),

    // recovery phrase
    NEXT_PUBLIC_RECOVERY_PHRASE_PUBLIC_KEY: z.string().default('invalid_recovery_phrase_public_key'),
});

export const envs = {
    shared: {
        NODE_ENV: process.env.NODE_ENV as NODE_ENV,
        VERSION: process.env.VERSION || '',
        COMMIT_HASH: process.env.COMMIT_HASH,
    },
    // Server-only secrets — populated only on the server. Gate on `typeof window`,
    // NOT `'browser' in process`: Next.js ≥16.3 defines `process.browser=false` at
    // runtime, which would make the latter true on the server and drop every secret
    // (FW-8040: Twitter got an empty oauth_consumer_key → code 215). The browser
    // bundle still gets `{}` (no leak) since `window` is defined there.
    internal: (typeof window === 'undefined' && !process.env.GITHUB_ACTIONS && !process.env.VITEST
        ? parseEnv(InternalEnvSchema, process.env)
        : {}) as z.infer<typeof InternalEnvSchema>,
    external: parseEnv(ExternalEnvSchema, {
        NEXT_PUBLIC_VERCEL_ENV: process.env.NEXT_PUBLIC_VERCEL_ENV,

        // urls
        NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,

        // features
        NEXT_PUBLIC_ACTIVATION_GUIDE: process.env.NEXT_PUBLIC_ACTIVATION_GUIDE,
        NEXT_PUBLIC_ACTIVITY_PARTICLE: process.env.NEXT_PUBLIC_ACTIVITY_PARTICLE,
        NEXT_PUBLIC_CALENDAR: process.env.NEXT_PUBLIC_CALENDAR,
        NEXT_PUBLIC_CHAT: process.env.NEXT_PUBLIC_CHAT,
        NEXT_PUBLIC_COMPOSE_GIF: process.env.NEXT_PUBLIC_COMPOSE_GIF,
        NEXT_PUBLIC_DM: process.env.NEXT_PUBLIC_DM,
        NEXT_PUBLIC_GROUP_CHAT: process.env.NEXT_PUBLIC_GROUP_CHAT,
        NEXT_PUBLIC_FIREFLY_DEV_API: process.env.NEXT_PUBLIC_FIREFLY_DEV_API,
        NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE: process.env.NEXT_PUBLIC_FIREFLY_DEV_KEY_GATE,
        NEXT_PUBLIC_FIREFLY_JWT_V3: process.env.NEXT_PUBLIC_FIREFLY_JWT_V3,
        NEXT_PUBLIC_IFRAME_BRIDGE: process.env.NEXT_PUBLIC_IFRAME_BRIDGE,
        NEXT_PUBLIC_FORCE_SIGNUP: process.env.NEXT_PUBLIC_FORCE_SIGNUP,
        NEXT_PUBLIC_FRAME_V1: process.env.NEXT_PUBLIC_FRAME_V1,
        NEXT_PUBLIC_FRAME_V2: process.env.NEXT_PUBLIC_FRAME_V2,
        NEXT_PUBLIC_FRAME: process.env.NEXT_PUBLIC_FRAME,
        NEXT_PUBLIC_SNAP: process.env.NEXT_PUBLIC_SNAP,
        NEXT_PUBLIC_NITTER: process.env.NEXT_PUBLIC_NITTER,
        NEXT_PUBLIC_KOO_SOCIAL: process.env.NEXT_PUBLIC_KOO_SOCIAL,
        NEXT_PUBLIC_OPENGRAPH: process.env.NEXT_PUBLIC_OPENGRAPH,
        NEXT_PUBLIC_POLL: process.env.NEXT_PUBLIC_POLL,
        NEXT_PUBLIC_POST_BY_ANONYMOUS: process.env.NEXT_PUBLIC_POST_BY_ANONYMOUS,
        NEXT_PUBLIC_POST_TRANSLATE: process.env.NEXT_PUBLIC_POST_TRANSLATE,
        NEXT_PUBLIC_PIN_CODE: process.env.NEXT_PUBLIC_PIN_CODE,
        NEXT_PUBLIC_SCHEDULE_POST: process.env.NEXT_PUBLIC_SCHEDULE_POST,
        NEXT_PUBLIC_SHORT_LINK: process.env.NEXT_PUBLIC_SHORT_LINK,
        NEXT_PUBLIC_SOLANA_DEV: process.env.NEXT_PUBLIC_SOLANA_DEV,
        NEXT_PUBLIC_TELEMETRY: process.env.NEXT_PUBLIC_TELEMETRY,
        NEXT_PUBLIC_THIRD_PARTY_AUTH: process.env.NEXT_PUBLIC_THIRD_PARTY_AUTH,
        NEXT_PUBLIC_TIPS: process.env.NEXT_PUBLIC_TIPS,
        NEXT_PUBLIC_TRADING_COMMENTS: process.env.NEXT_PUBLIC_TRADING_COMMENTS,
        NEXT_PUBLIC_WALLET_MIX: process.env.NEXT_PUBLIC_WALLET_MIX,
        NEXT_PUBLIC_WORLD_CUP: process.env.NEXT_PUBLIC_WORLD_CUP,
        NEXT_PUBLIC_LENS_SIGNUP: process.env.NEXT_PUBLIC_LENS_SIGNUP,
        NEXT_PUBLIC_FARCASTER_SIGNUP: process.env.NEXT_PUBLIC_FARCASTER_SIGNUP,
        NEXT_PUBLIC_FARCASTER_RECOVERY_PHRASE: process.env.NEXT_PUBLIC_FARCASTER_RECOVERY_PHRASE,
        NEXT_PUBLIC_X_WEBHOOK_RECEIVER_IDS: process.env.NEXT_PUBLIC_X_WEBHOOK_RECEIVER_IDS,
        NEXT_PUBLIC_CARDS_FEATURES: process.env.NEXT_PUBLIC_CARDS_FEATURES,
        NEXT_PUBLIC_RENAISS_NETWORK: process.env.NEXT_PUBLIC_RENAISS_NETWORK,

        // app scheme url
        NEXT_PUBLIC_FIREFLY_DOWNLOAD_LINK: process.env.NEXT_PUBLIC_FIREFLY_DOWNLOAD_LINK,

        // w3m
        NEXT_PUBLIC_W3M_PROJECT_ID: process.env.NEXT_PUBLIC_W3M_PROJECT_ID,

        // firebase
        NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
        NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
        NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
        NEXT_PUBLIC_FIREBASE_VAPID_KEY: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,

        // lens
        NEXT_PUBLIC_LENS_APP_ADDRESS: process.env.NEXT_PUBLIC_LENS_APP_ADDRESS,

        // passcode
        NEXT_PUBLIC_PASSCODE_PUBLIC_KEY: process.env.NEXT_PUBLIC_PASSCODE_PUBLIC_KEY,
        NEXT_PUBLIC_PASSCODE_PUBLIC_KEY_STAGING: process.env.NEXT_PUBLIC_PASSCODE_PUBLIC_KEY_STAGING,
        NEXT_PUBLIC_PASSCODE_IV: process.env.NEXT_PUBLIC_PASSCODE_IV,

        // recovery phrase
        NEXT_PUBLIC_RECOVERY_PHRASE_PUBLIC_KEY: process.env.NEXT_PUBLIC_RECOVERY_PHRASE_PUBLIC_KEY,
    }),
};

export const SITE_URL = envs.external.NEXT_PUBLIC_SITE_URL || 'https://firefly.social';

export const MAX_POST_SIZE_PER_THREAD = envs.shared.NODE_ENV === NodeEnv.Development ? 10 : 25;

export const REQUIRE_LOGIN_SOURCES: RequestedLoginSource[] =
    envs.external.NEXT_PUBLIC_NITTER === STATUS.Enabled ? [] : [Source.Twitter];

export const REQUIRE_LOGIN_SOURCES_IN_SEARCH: SocialSource[] =
    envs.external.NEXT_PUBLIC_NITTER === STATUS.Enabled ? [Source.Bsky] : [Source.Twitter, Source.Bsky];

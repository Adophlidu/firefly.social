import type { Ltp1CreatorIdentities, Ltp1IdentityPlatform } from '#/helpers/ltp1/contexts.js';
import { ltp1Digest, type Ltp1DigestKind } from '#/helpers/ltp1/protocol.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';

/**
 * Shared input validation for the LTP-1 producers (one file per context family
 * next to this one: `polymarket.ts`, `perps.ts`, `token.ts`). Every producer
 * validates its input and throws instead of emitting a set the protocol's
 * validators would reject.
 */

/**
 * `{ takeTags, takeAttributes }` every Take opener opens the compose
 * modal with (the store's carrier names are the generic ones — see
 * `ComposeModalOpenProps`). Replies omit them entirely: they carry only the
 * position attribute, so they never match any surface's tag query.
 */
export interface TakeMetadataPayload {
    takeTags: string[];
    takeAttributes?: MetadataAttribute[];
}

const TX_HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;
const ZERO_TX_HASH_PATTERN = /^0x0{64}$/;
const EVM_ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
const CHAIN_ID_PATTERN = /^[1-9][0-9]*$/;
const DECIMAL_STRING_PATTERN = /^-?(0|[1-9][0-9]*)(\.[0-9]+)?$/;

export const UNSIGNED_INTEGER_STRING_PATTERN = /^(0|[1-9][0-9]*)$/;

const CATEGORY_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FIREFLY_UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IDENTITY_PLATFORMS: readonly Ltp1IdentityPlatform[] = ['firefly', 'lens', 'farcaster', 'bluesky', 'ens', 'x'];

export function fail(message: string): never {
    throw new Error(`LTP-1: ${message}`);
}

export function assertNonEmpty(value: string, field: string): string {
    if (!value.trim()) fail(`${field} is required`);
    return value;
}

/** Spec §5.5: EVM addresses are lowercased before they enter a context or a digest. */
export function normalizeEvmAddress(address: string, field: string): string {
    if (!EVM_ADDRESS_PATTERN.test(address)) fail(`${field} is not an EVM address: "${address}"`);
    return address.toLowerCase();
}

export function normalizeTxHash(txHash: string, field: string): string {
    if (!TX_HASH_PATTERN.test(txHash) || ZERO_TX_HASH_PATTERN.test(txHash)) {
        fail(`${field} must be a complete nonzero 0x-prefixed 32-byte hash`);
    }
    return txHash.toLowerCase();
}

export function assertUnixSeconds(value: number, field: string): number {
    if (!Number.isSafeInteger(value) || value < 0) fail(`${field} must be non-negative integer Unix seconds`);
    return value;
}

export function assertDecimalString(value: string, field: string): string {
    if (!DECIMAL_STRING_PATTERN.test(value)) fail(`${field} must be a decimal string: "${value}"`);
    return value;
}

/** `ltp1/category/<path>` for every ancestor of every category (spec §4: keep category ancestors). */
export function ltp1CategoryTags(categories: readonly string[]): string[] {
    return categories.flatMap((category) => {
        if (!CATEGORY_PATTERN.test(category)) fail(`invalid category "${category}"`);
        const segments = category.split('/');
        return segments.map((_, index) => `ltp1/category/${segments.slice(0, index + 1).join('/')}`);
    });
}

export function ltp1PlatformTag(platform: string): string {
    if (!SLUG_PATTERN.test(platform)) fail(`invalid platform "${platform}"`);
    return `ltp1/platform/${platform}`;
}

export function ltp1DigestTag(prefix: string, kind: Ltp1DigestKind, id: string) {
    return `${prefix}${ltp1Digest(kind, id)}`;
}

// ---- creatorIdentities (spec §4.4) --------------------------------------------------

/** Lowercase EVM wallets; other chains keep their case. */
function normalizeWallet(address: string, field: string): string {
    assertNonEmpty(address, field);
    return EVM_ADDRESS_PATTERN.test(address) ? address.toLowerCase() : address;
}

export function buildCreatorIdentities(input: Ltp1CreatorIdentities): Ltp1CreatorIdentities {
    const senderWallet = normalizeWallet(input.wallet.senderWallet, 'creatorIdentities.wallet.senderWallet');
    const ownerWallet =
        input.wallet.ownerWallet === undefined
            ? undefined
            : normalizeWallet(input.wallet.ownerWallet, 'creatorIdentities.wallet.ownerWallet');
    const identity = input.identities;
    if (identity) {
        if (!IDENTITY_PLATFORMS.includes(identity.platform)) fail(`unsupported identity platform ${identity.platform}`);
        assertNonEmpty(identity.id, 'creatorIdentities.identities.id');
        if (identity.platform === 'firefly' && !FIREFLY_UUID_V4_PATTERN.test(identity.id)) {
            fail('a Firefly identity id must be a UUID v4');
        }
        if ((identity.platform === 'farcaster' || identity.platform === 'x') && !CHAIN_ID_PATTERN.test(identity.id)) {
            fail(`a ${identity.platform} identity id must be a positive decimal string`);
        }
    }
    const handle = identity?.handle?.replace(/^@/, '');
    return {
        wallet: { senderWallet, ...(ownerWallet ? { ownerWallet } : {}) },
        ...(identity
            ? {
                  identities: {
                      platform: identity.platform,
                      id:
                          identity.platform === 'lens' && EVM_ADDRESS_PATTERN.test(identity.id)
                              ? identity.id.toLowerCase()
                              : identity.id,
                      ...(identity.name?.trim() ? { name: identity.name } : {}),
                      ...(handle?.trim() ? { handle } : {}),
                  },
              }
            : {}),
    };
}

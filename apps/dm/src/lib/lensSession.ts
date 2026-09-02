import { SessionType } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { parseJson } from '@dimensiondev/utils/parseJson';

import { logger } from '#/lib/logger.js';

/**
 * apps/dm is served through apps/web's `/dm-iframe` rewrite, so it shares web's origin and can
 * read the very `lens-state` entry web's profile store persists. This module is a deliberately
 * minimal reader of that entry: it must not import web's `getSessionFromStorage`, which drags in
 * SessionFactory, zod schemas and the profile stores.
 *
 * Storage shape (written by apps/web's zustand persist middleware):
 *
 *     lens-state -> { "state": { "currentProfileSession": "<serialized>", "currentProfile": {…} }, … }
 *
 * and `<serialized>` is the output of `LensSession.serialize()` in
 * `apps/web/src/providers/lens/Session.ts` (whose base64 body comes from `BaseSession.serialize()`
 * in `apps/web/src/providers/base/Session.ts`):
 *
 *     Lens:<base64 of {type,token,profileId,createdAt,expiresAt}>:<refreshToken>:<address>:<identityToken>
 *
 * ⚠️ That method carries the mirror of this note: the two must change together. `tests/lib/
 * lensSession.test.ts` pins the format so a drift fails here rather than silently signing DM out.
 *
 * Only the token, the wallet address and the display fields are read here; refreshing is the
 * host's job (see the DM_REFRESH_LENS_SESSION bridge call).
 */
export const LENS_STORAGE_KEY = 'lens-state';

export interface DmLensProfile {
    handle: string | null;
    displayName: string | null;
    pfp: string | null;
}

export interface DmLensIdentity {
    /** Wallet address that owns the Lens profile; the account every Orb DM call is keyed on. */
    account: string;
    profileId: string;
    token: string;
    profile: DmLensProfile | null;
}

interface PersistedSessionBody {
    type?: unknown;
    token?: unknown;
    profileId?: unknown;
}

function readString(value: unknown): string | null {
    return typeof value === 'string' && value ? value : null;
}

function decodeSessionBody(encoded: string): PersistedSessionBody | null {
    try {
        return parseJson<PersistedSessionBody>(atob(encoded)) ?? null;
    } catch {
        // A truncated or non-base64 entry means "no session", never a crash on first paint.
        return null;
    }
}

function readProfile(value: unknown): DmLensProfile | null {
    if (!value || typeof value !== 'object') return null;
    const profile = value as Record<string, unknown>;
    return {
        handle: readString(profile.handle),
        displayName: readString(profile.displayName),
        pfp: readString(profile.pfp),
    };
}

/** Reads the persisted Lens identity, or null when signed out / the entry is unreadable. */
export function readLensIdentityFromStorage(): DmLensIdentity | null {
    if (!bom.localStorage) return null;

    const raw = bom.localStorage.getItem(LENS_STORAGE_KEY);
    if (!raw) return null;

    const parsed = parseJson<{ state?: { currentProfileSession?: unknown; currentProfile?: unknown } }>(raw);
    const serialized = readString(parsed?.state?.currentProfileSession);
    if (!serialized) return null;

    const [type, encodedBody, , address] = serialized.split(':');
    if (type !== SessionType.Lens || !encodedBody) return null;

    const body = decodeSessionBody(encodedBody);
    const token = readString(body?.token);
    const account = readString(address);
    if (!token || !account) {
        logger.warn('Ignoring a Lens session with no token or address.');
        return null;
    }

    return {
        account,
        profileId: readString(body?.profileId) ?? '',
        token,
        profile: readProfile(parsed?.state?.currentProfile),
    };
}

/**
 * The access token for `account`, or null when no stored session belongs to it. A session for a
 * different address counts as no session: an in-flight query started under the previous account
 * must never be replayed with the new account's credentials.
 */
export function readLensTokenForAccount(account: string): string | null {
    const identity = readLensIdentityFromStorage();
    if (!identity) return null;
    return identity.account.toLowerCase() === account.toLowerCase() ? identity.token : null;
}

import type { Response } from '@dimensiondev/types/firefly';
import { AbortError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { fetchJson } from '#/helpers/fetchJson.js';
import type { FireflySession } from '#/providers/firefly/Session.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export type BoundFireflyLookupParam =
    | { bskyDid: string }
    | { twitterId: string }
    | { fid: string }
    | { lensProfileId: string }
    | { walletAddress: string }
    | { solanaAddress: string };

export interface BoundFireflyAccount {
    profileId: string;
    displayName: string;
    avatar: string;
}

interface SimpleProfileItem {
    firefly?: {
        displayName?: string | null;
        avatar?: string | null;
        profileId?: string | null;
    } | null;
}

/**
 * Resolve the current Firefly numeric UID used by `/v1/user/simpleProfiles`.
 * Prefers the session payload UID, then the hydrated Firefly profile id, then session.profileId.
 */
export function resolveCurrentFireflyUid(
    session?: FireflySession | null,
    currentProfile?: Pick<Profile, 'profileId'> | null,
): string | null {
    const uid = session?.payload?.uid || currentProfile?.profileId || session?.profileId;
    return uid ? String(uid) : null;
}

export function isBoundToDifferentFireflyAccount(
    bound: BoundFireflyAccount | null,
    currentFireflyUid?: string | null,
): bound is BoundFireflyAccount {
    if (!bound?.profileId || !currentFireflyUid) return false;
    return bound.profileId !== currentFireflyUid;
}

/**
 * Look up which Firefly account (if any) currently owns the given external identity
 * using the public `/v1/user/simpleProfiles` endpoint.
 * Returns `null` on lookup failure so callers never block binding or error UI.
 */
export async function getBoundFireflyAccount(
    param: BoundFireflyLookupParam,
    signal?: AbortSignal,
): Promise<BoundFireflyAccount | null> {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/user/simpleProfiles', param);

    try {
        const response = await fetchJson<Response<SimpleProfileItem[]>>(
            url,
            {
                method: 'GET',
                signal,
            },
            { noStrictOK: true },
        );
        const firefly = response?.data?.[0]?.firefly;
        if (!firefly?.profileId) return null;

        return {
            profileId: String(firefly.profileId),
            displayName: firefly.displayName ?? '',
            avatar: firefly.avatar ?? '',
        };
    } catch (error) {
        if (AbortError.is(error)) throw error;
        return null;
    }
}

import type { SessionType, Source } from '@dimensiondev/enums';
import { vi } from 'vitest';

import type { Account } from '#/providers/types/Account.js';

/**
 * A never-expiring Lens-shaped session. `Session` carries behaviour the store
 * tests never exercise, so the object is cast to the caller's session type.
 */
export function createLensLikeSession<T>(profileId: string, type: SessionType): T {
    return {
        createdAt: 0,
        expiresAt: Number.POSITIVE_INFINITY,
        parent: null,
        profileId,
        refreshToken: `refresh-${profileId}`,
        serialize: vi.fn(() => profileId),
        token: `token-${profileId}`,
        type,
    } as unknown as T;
}

/** An account whose profile and session both belong to `profileId`. */
export function createLensLikeAccount(
    profileId: string,
    { profileSource, source, type }: { profileSource: Source; source: Source; type: SessionType },
): Account {
    return {
        profile: {
            displayName: profileId,
            handle: profileId,
            pfp: '',
            profileId,
            profileSource,
            source,
        },
        session: createLensLikeSession(profileId, type),
    } as unknown as Account;
}

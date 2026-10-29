import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import type { ProfileSource, SocialSource } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { parseJson } from '@dimensiondev/utils/parseJson';
import type { z } from 'zod/v3';

import { resolveProfileStorageKey } from '#/helpers/resolveProfileStorageKey.js';
import { logger } from '#/libs/Logger.js';
import { type ProfileSchema, ProfileStoreSchema } from '#/schemas/ProfileStore.js';

type StateProfile = z.infer<typeof ProfileSchema>;

export function getCurrentProfileFromStorage<T extends ProfileSource>(source: T): StateProfile | null {
    if (typeof window === 'undefined') return null;
    const state = bom.localStorage?.getItem(resolveProfileStorageKey(source));
    if (!state) return null;

    const parsed = ProfileStoreSchema.safeParse(parseJson(state));
    if (!parsed.success) {
        logger.error('Failed to parse profile state from storage', parsed.error);
        return null;
    }

    // No profile found
    if (!parsed.data.state.currentProfile) return null;
    return parsed.data.state.currentProfile as StateProfile;
}

export function getCurrentProfileAllFromStorage(): Record<SocialSource, StateProfile | null> {
    return Object.fromEntries(
        SORTED_SOCIAL_SOURCES.map((source) => [source, getCurrentProfileFromStorage(source)]),
    ) as Record<SocialSource, StateProfile | null>;
}

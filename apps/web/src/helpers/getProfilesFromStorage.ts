import { EMPTY_LIST } from '@dimensiondev/constants';
import type { ProfileSource } from '@dimensiondev/enums';
import { bom } from '@dimensiondev/utils/bom';
import { parseJson } from '@dimensiondev/utils/parseJson';
import type { z } from 'zod/v3';

import { resolveProfileStorageKey } from '#/helpers/resolveProfileStorageKey.js';
import { logger } from '#/libs/Logger.js';
import { type ProfileSchema, ProfileStoreSchema } from '#/schemas/ProfileStore.js';

type StateProfile = z.infer<typeof ProfileSchema>;

export function getProfilesFromStorage<T extends ProfileSource>(source: T, onlyValidSession = false): StateProfile[] {
    if (typeof window === 'undefined') return EMPTY_LIST;

    const state = bom.localStorage?.getItem(resolveProfileStorageKey(source));
    if (!state) return EMPTY_LIST;

    const parsed = ProfileStoreSchema.safeParse(parseJson(state));
    if (!parsed.success) {
        logger.error('Failed to parse profile state from storage', parsed.error);
        return EMPTY_LIST;
    }

    const accounts = parsed.data.state.accounts;
    if (!onlyValidSession) return accounts.map((x) => x.profile);

    return accounts
        .filter((account) => {
            try {
                const parts = account.session.split(':');
                const body = JSON.parse(atob(parts[1]));
                return typeof body.expiresAt === 'number' && body.expiresAt > Date.now();
            } catch {
                return false;
            }
        })
        .map((x) => x.profile);
}

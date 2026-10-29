import type { ProfileSource } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { bom } from '@dimensiondev/utils/bom';
import { parseJson } from '@dimensiondev/utils/parseJson';
import type { z } from 'zod/v3';

import { setSessionStateToStorage } from '#/helpers/createSessionStorage.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { resolveProfileStorageKey } from '#/helpers/resolveProfileStorageKey.js';
import { logger } from '#/libs/Logger.js';
import { SessionFactory } from '#/providers/base/SessionFactory.js';
import type { Session } from '#/providers/types/Session.js';
import { ProfileStoreSchema } from '#/schemas/ProfileStore.js';

function updateProfileStorage(source: ProfileSource, session: Session) {
    const storageKey = resolveProfileStorageKey(source);
    const stateStr = bom.localStorage?.getItem(storageKey);
    if (!stateStr) return;

    const jsonData = parseJson<z.infer<typeof ProfileStoreSchema>>(stateStr);
    const parsed = ProfileStoreSchema.safeParse(jsonData);
    if (!parsed.success || !jsonData) {
        logger.error('Failed to parse profile state from storage', parsed.error);
        return;
    }

    const currentProfile = jsonData.state.currentProfile;
    if (!currentProfile) return;

    setSessionStateToStorage(storageKey, {
        ...jsonData,
        state: {
            ...jsonData.state,
            accounts: jsonData.state.accounts.map((x) => {
                return {
                    ...x,
                    session: isSameProfile(x.profile, currentProfile)
                        ? session
                        : SessionFactory.createSession(x.session),
                };
            }),
            currentProfileSession: session,
        },
    });
}

export function updateCurrentSessionToStorage(source: ProfileSource, session: Session) {
    try {
        updateProfileStorage(source, session);
    } catch (error) {
        captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'updateCurrentSessionToStorage' });
        logger.error('Failed to update current session to storage', error);
    }
}

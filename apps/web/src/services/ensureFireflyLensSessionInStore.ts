import { Source } from '@dimensiondev/enums';

import { logger } from '@/libs/Logger.js';
import { ensureFireflyLensSessionIsValid } from '@/providers/firefly-lens/ensureFireflyLensSessionIsValid.js';
import { fetchFireflyLensSession } from '@/providers/firefly-lens/fetchFireflyLensSession.js';
import type { FireflyLensSession } from '@/providers/firefly-lens/Session.js';
import { getLensProfileById } from '@/providers/lens/getLensProfileById.js';
import type { Account } from '@/providers/types/Account.js';
import type { ProfileState } from '@/store/useProfileStore/createProfileState.js';

/**
 * Populate the Firefly Social Account store on boot. If a session is already
 * persisted, just resume it locally (no network call). Otherwise — first load
 * post-ship, or after a purge — recover it from `GET /v2/lens_account/account`.
 * Never surfaces an error to the user: this account is invisible to them, so any
 * failure here just means "no session yet," retried lazily whenever it's next needed.
 */
export async function ensureFireflyLensSessionInStore(state: ProfileState) {
    if (state.currentProfile && state.currentProfileSession) {
        try {
            const validSession = await ensureFireflyLensSessionIsValid(
                state.currentProfileSession as FireflyLensSession,
            );
            state.addAccount({ profile: state.currentProfile, session: validSession }, true);
        } catch (error) {
            logger.warn('Failed to resume Firefly Lens session, clearing stale state.', error);
            state.clear();
        }

        return;
    }

    const session = await fetchFireflyLensSession();
    if (!session) return;

    try {
        const profile = await getLensProfileById(session.profileId);
        const account: Account = {
            profile: { ...profile, profileSource: Source.FireflyLens },
            session,
        };
        state.addAccount(account, true);
    } catch (error) {
        logger.warn('Failed to hydrate Firefly Lens profile after recovering session.', error);
    }
}

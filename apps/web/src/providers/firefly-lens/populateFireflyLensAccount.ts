import { Source } from '@dimensiondev/enums';

import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import type { Account } from '#/providers/types/Account.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

/** Hydrate + store + resume a freshly-obtained Firefly Social Account session. */
export async function populateFireflyLensAccount(session: FireflyLensSession): Promise<Account> {
    const parentProfileId = fireflySessionHolder.session?.profileId;
    const startingTransition = fireflyLensSessionHolder.transitionGeneration;
    if (!parentProfileId) throw new SessionTransitionSupersededError();

    const profile = await getLensProfileById(session.profileId);
    if (
        fireflySessionHolder.session?.profileId !== parentProfileId ||
        fireflyLensSessionHolder.transitionGeneration !== startingTransition
    ) {
        throw new SessionTransitionSupersededError();
    }

    const account: Account = { profile: { ...profile, profileSource: Source.FireflyLens }, session };
    const resumedTransition = startingTransition + 1;
    await fireflyLensSessionHolder.resumeSession(session);
    if (
        fireflySessionHolder.session?.profileId !== parentProfileId ||
        fireflyLensSessionHolder.transitionGeneration !== resumedTransition
    ) {
        throw new SessionTransitionSupersededError();
    }

    useFireflyLensProfileStore.getState().addAccount(account, true);

    return account;
}

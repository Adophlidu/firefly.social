import { Source } from '@dimensiondev/enums';

import type { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import type { Account } from '#/providers/types/Account.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

/** Hydrate + store + resume a freshly-obtained Firefly Social Account session. */
export async function populateFireflyLensAccount(session: FireflyLensSession): Promise<Account> {
    const profile = await getLensProfileById(session.profileId);
    const account: Account = { profile: { ...profile, profileSource: Source.FireflyLens }, session };

    useFireflyLensProfileStore.getState().addAccount(account, true);
    await fireflyLensSessionHolder.resumeSession(session);

    return account;
}

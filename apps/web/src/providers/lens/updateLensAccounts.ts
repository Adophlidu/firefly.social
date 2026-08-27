import { MAX_ACCOUNT_COUNT_PER_SOURCE } from '@dimensiondev/constants/static';
import { AsyncStatus } from '@dimensiondev/enums';

import { isSameAccount } from '#/helpers/isSameAccount.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import type { Account } from '#/providers/types/Account.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

export async function updateLensAccounts(newAccounts: Account[]) {
    const accounts = useLensProfileStore.getState().accounts;
    const accountsToAdd = newAccounts
        .filter((account) => {
            return !accounts.some((x) => isSameAccount(x, account));
        })
        .slice(0, Math.max(0, MAX_ACCOUNT_COUNT_PER_SOURCE - accounts.length));
    if (!accountsToAdd.length) return;

    const state = useLensProfileStore.getState();
    if (state.currentProfileSession) {
        accountsToAdd.forEach((account) => state.addAccount(account, false));
        return;
    }

    const previousAccounts = [...state.accounts];
    const firstAccount = accountsToAdd[0];
    state.__setStatus__(AsyncStatus.Pending);

    try {
        accountsToAdd.forEach((account) => state.addAccount(account, false));
        state.updateCurrentAccount(firstAccount);
        await lensSessionHolder.resumeSession(firstAccount.session as LensSession);
    } catch (error) {
        lensSessionHolder.removeSession();
        state.updateAccounts(previousAccounts);
        state.resetCurrentAccount();
        throw error;
    } finally {
        state.__setStatus__(AsyncStatus.Idle);
    }
}

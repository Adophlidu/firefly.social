import { beforeEach, describe, expect, test, vi } from 'vitest';

const { addAccount, bindOrRestoreFireflySession, enqueueSuccessMessage, fireflyState } = vi.hoisted(() => ({
    addAccount: vi.fn(),
    bindOrRestoreFireflySession: vi.fn(),
    enqueueSuccessMessage: vi.fn(),
    fireflyState: { currentProfileSession: null as object | null },
}));

vi.mock('#/helpers/enqueueMessage.js', () => ({ enqueueSuccessMessage }));
vi.mock('#/providers/twitter/SocialMedia.js', () => ({ twitterSocialMediaProxy: {} }));
vi.mock('#/providers/twitter/Session.js', () => ({
    TwitterSession: { from: (profileId: string) => ({ profileId, type: 'Twitter' }) },
}));
vi.mock('#/services/account.js', () => ({ addAccount }));
vi.mock('#/services/bindOrRestoreFireflySession.js', () => ({ bindOrRestoreFireflySession }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => fireflyState },
}));

import { addTwitterAccount } from '#/providers/twitter/addTwitterAccount.js';
import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const payload = { clientId: '42' } as SessionPayload;
const profile = { profileId: '42' } as Profile;
const restoredFirefly = { profileId: 'ff' };

describe('addTwitterAccount', () => {
    beforeEach(() => {
        addAccount.mockReset();
        addAccount.mockResolvedValue(true);
        bindOrRestoreFireflySession.mockReset();
        bindOrRestoreFireflySession.mockResolvedValue(restoredFirefly);
        enqueueSuccessMessage.mockClear();
        fireflyState.currentProfileSession = null;
    });

    test('a returning login with a Firefly session skips the Firefly restore', async () => {
        fireflyState.currentProfileSession = { profileId: 'ff' };

        await addTwitterAccount(payload, profile, false);

        expect(bindOrRestoreFireflySession).not.toHaveBeenCalled();
        expect(addAccount).toHaveBeenCalledWith(
            expect.objectContaining({ fireflySession: undefined }),
            expect.objectContaining({ skipResumeFireflySession: true }),
        );
    });

    test('a returning login without a Firefly session restores it instead of staying half-logged-in', async () => {
        await addTwitterAccount(payload, profile, false);

        expect(bindOrRestoreFireflySession).toHaveBeenCalledOnce();
        expect(addAccount).toHaveBeenCalledWith(
            expect.objectContaining({ fireflySession: restoredFirefly }),
            expect.objectContaining({
                skipBelongsToCheck: false,
                skipResumeFireflySession: false,
                skipSyncAccounts: false,
            }),
        );
        // Recovery is silent: no "connected" toast for a login the user didn't just make.
        expect(enqueueSuccessMessage).not.toHaveBeenCalled();
    });

    test('a failed restore does not commit the X account', async () => {
        bindOrRestoreFireflySession.mockRejectedValue(new Error('restore failed'));

        await expect(addTwitterAccount(payload, profile, false)).rejects.toThrow('restore failed');
        expect(addAccount).not.toHaveBeenCalled();
    });

    test('a new login binds Firefly and confirms the connection', async () => {
        fireflyState.currentProfileSession = { profileId: 'ff' };

        await addTwitterAccount(payload, profile, true);

        expect(bindOrRestoreFireflySession).toHaveBeenCalledOnce();
        expect(enqueueSuccessMessage).toHaveBeenCalledOnce();
    });
});

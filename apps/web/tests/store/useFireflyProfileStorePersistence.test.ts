// @vitest-environment jsdom

import { beforeEach, expect, test, vi } from 'vitest';

import { createDummyProfileFromFireflySession } from '#/helpers/createDummyProfile.js';
import { createSessionStorage } from '#/helpers/createSessionStorage.js';
import { FireflySession } from '#/providers/firefly/Session.js';
import type { Account } from '#/providers/types/Account.js';

const mocks = vi.hoisted(() => ({
    resumeSession: vi.fn(),
}));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { resumeSession: mocks.resumeSession },
}));

import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

beforeEach(() => {
    localStorage.clear();
    useFireflyProfileStore.getState().clear();
    mocks.resumeSession.mockClear();
});

test('persists and rehydrates the replacement Firefly session', async () => {
    const session = new FireflySession(
        'firefly-b',
        'legacy-token-b',
        null,
        null,
        false,
        { displayName: 'Firefly B', uid: '2283485284' },
        null,
    );
    const account = {
        profile: createDummyProfileFromFireflySession(session),
        session,
    } satisfies Account;

    const state = useFireflyProfileStore.getState();
    state.updateAccounts([account]);
    state.updateCurrentAccount(account);

    const persisted = JSON.parse(localStorage.getItem('firefly-state') ?? 'null') as {
        state?: { currentProfileSession?: string };
    } | null;
    expect(persisted?.state?.currentProfileSession).toBe(session.serialize());

    const rehydrated = await createSessionStorage().getItem('firefly-state');
    const rehydratedSession = rehydrated?.state.currentProfileSession as FireflySession | null | undefined;
    expect(rehydratedSession?.profileId).toBe('firefly-b');
    expect(rehydratedSession?.payload?.uid).toBe('2283485284');
});

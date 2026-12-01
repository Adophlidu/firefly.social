import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    uid: '42' as string | undefined,
    lensProfileId: '0xaa' as string | undefined,
    hasFireflyLens: true,
}));

vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: {
        getState: () => ({ currentProfile: mocks.hasFireflyLens ? { profileId: '0xff' } : null }),
    },
}));

vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: {
        getState: () => ({ currentProfile: mocks.uid ? { profileId: mocks.uid } : null }),
    },
}));
vi.mock('#/store/useProfileStore/useLensProfileStore.js', () => ({
    useLensProfileStore: {
        getState: () => ({ currentProfile: mocks.lensProfileId ? { profileId: mocks.lensProfileId } : null }),
    },
}));

const { readTakeUsesOwnLens, TAKE_ACCOUNT_FIREFLY_LENS, useTakeAccountStore } =
    await import('#/store/useTakeAccountStore.js');

beforeEach(() => {
    mocks.uid = '42';
    mocks.lensProfileId = '0xaa';
    mocks.hasFireflyLens = true;
    useTakeAccountStore.setState({ byUid: {} });
});

describe('readTakeUsesOwnLens', () => {
    test('without a Firefly Lens account the own Lens account is used', () => {
        mocks.hasFireflyLens = false;
        expect(readTakeUsesOwnLens()).toBe(true);
    });

    test('without any Lens account of their own the Firefly Lens account is used', () => {
        mocks.lensProfileId = undefined;
        useTakeAccountStore.getState().setTakeAccount('42', '0xaa');
        expect(readTakeUsesOwnLens()).toBe(false);
    });

    test('defaults to the Firefly Lens account when the user has both', () => {
        expect(readTakeUsesOwnLens()).toBe(false);
    });

    test('uses the own Lens account picked last time while it is still current', () => {
        useTakeAccountStore.getState().setTakeAccount('42', '0xaa');
        expect(readTakeUsesOwnLens()).toBe(true);
    });

    test('falls back to the Firefly Lens account once another Lens account is current', () => {
        useTakeAccountStore.getState().setTakeAccount('42', '0xaa');
        mocks.lensProfileId = '0xbb';
        expect(readTakeUsesOwnLens()).toBe(false);
    });

    test('keeps the Firefly Lens choice', () => {
        useTakeAccountStore.getState().setTakeAccount('42', TAKE_ACCOUNT_FIREFLY_LENS);
        expect(readTakeUsesOwnLens()).toBe(false);
    });

    test('the choice is per Firefly user', () => {
        useTakeAccountStore.getState().setTakeAccount('7', '0xaa');
        expect(readTakeUsesOwnLens()).toBe(false);
    });

    test('signed out of Firefly: never the own account', () => {
        useTakeAccountStore.getState().setTakeAccount('42', '0xaa');
        mocks.uid = undefined;
        expect(readTakeUsesOwnLens()).toBe(false);
    });
});

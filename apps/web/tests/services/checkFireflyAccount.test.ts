import { beforeEach, describe, expect, test, vi } from 'vitest';

// A minimal zustand-shaped store: vi.hoisted runs before imports, so zustand itself is not available here.
const { usePreferencesState, getAllConnections } = vi.hoisted(() => {
    type CheckedMap = Record<string, boolean>;
    let checkedMap: CheckedMap = {};
    return {
        usePreferencesState: {
            getState: () => ({
                preferences: { FIREFLY_ACCOUNT_CHECKED_MAP: checkedMap },
                setPreference(_key: 'FIREFLY_ACCOUNT_CHECKED_MAP', update: (prev: CheckedMap) => CheckedMap) {
                    checkedMap = update(checkedMap);
                },
            }),
            reset() {
                checkedMap = {};
            },
            seed(map: CheckedMap) {
                checkedMap = map;
            },
        },
        getAllConnections: vi.fn(),
    };
});

vi.mock('#/store/usePreferenceStore.js', () => ({ usePreferencesState }));
vi.mock('#/providers/firefly/endpoint/getAllConnections.js', () => ({ getAllConnections }));
const queryClient = vi.hoisted(() => ({ fetchQuery: vi.fn(), setQueryData: vi.fn() }));
vi.mock('#/configs/queryClient.js', () => ({ queryClient }));

import { checkFireflyAccount, recordFireflyAccountCheck } from '#/services/checkFireflyAccount.js';

function connections(overrides: { displayName?: string; avatar?: string }) {
    return {
        account: [
            {
                account_id: { high: 0, low: 1 },
                id: 'firefly',
                name: 'firefly',
                platform: 'firefly',
                connected: true,
                uid: 'uid-1',
                ...overrides,
            },
        ],
    };
}

describe('checkFireflyAccount', () => {
    beforeEach(() => {
        usePreferencesState.reset();
        getAllConnections.mockReset();
    });

    test('has no account without a session', async () => {
        await expect(checkFireflyAccount(undefined)).resolves.toEqual({ hasFireflyAccount: false });
        expect(getAllConnections).not.toHaveBeenCalled();
    });

    test('trusts the checked map without a request', async () => {
        usePreferencesState.seed({ 'uid-1': true });
        await expect(checkFireflyAccount('uid-1')).resolves.toEqual({ hasFireflyAccount: true });
        expect(getAllConnections).not.toHaveBeenCalled();
    });

    test('a complete profile is remembered in the checked map', async () => {
        getAllConnections.mockResolvedValue(connections({ displayName: 'dudu', avatar: 'https://cdn/a.png' }));
        await expect(checkFireflyAccount('uid-1')).resolves.toEqual({
            hasFireflyAccount: true,
            displayName: 'dudu',
            avatar: 'https://cdn/a.png',
        });
        expect(usePreferencesState.getState().preferences.FIREFLY_ACCOUNT_CHECKED_MAP).toEqual({ 'uid-1': true });
    });

    test('a profile with a display name but no avatar is not an account and is not remembered', async () => {
        getAllConnections.mockResolvedValue(connections({ displayName: 'dudu' }));
        await expect(checkFireflyAccount('uid-1')).resolves.toEqual({
            hasFireflyAccount: false,
            displayName: 'dudu',
            avatar: undefined,
        });
        expect(usePreferencesState.getState().preferences.FIREFLY_ACCOUNT_CHECKED_MAP).toEqual({});
    });

    test('a profile missing its display name is not an account and is not remembered', async () => {
        getAllConnections.mockResolvedValue(connections({ avatar: 'https://cdn/a.png' }));
        await expect(checkFireflyAccount('uid-1')).resolves.toMatchObject({ hasFireflyAccount: false });
        expect(usePreferencesState.getState().preferences.FIREFLY_ACCOUNT_CHECKED_MAP).toEqual({});
    });

    test('recordFireflyAccountCheck remembers and caches a check made from fetched connections', () => {
        const check = recordFireflyAccountCheck(
            'uid-1',
            connections({ displayName: 'dudu', avatar: 'https://cdn/a.png' }).account,
        );
        expect(check).toEqual({ hasFireflyAccount: true, displayName: 'dudu', avatar: 'https://cdn/a.png' });
        expect(usePreferencesState.getState().preferences.FIREFLY_ACCOUNT_CHECKED_MAP).toEqual({ 'uid-1': true });
        expect(queryClient.setQueryData).toHaveBeenCalledWith(['check-firefly-account', 'uid-1'], check);
    });

    test('recordFireflyAccountCheck caches an incomplete profile without remembering it', () => {
        const check = recordFireflyAccountCheck('uid-1', connections({ avatar: 'https://cdn/a.png' }).account);
        expect(check.hasFireflyAccount).toBe(false);
        expect(usePreferencesState.getState().preferences.FIREFLY_ACCOUNT_CHECKED_MAP).toEqual({});
        expect(queryClient.setQueryData).toHaveBeenCalledWith(['check-firefly-account', 'uid-1'], check);
    });
});

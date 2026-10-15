import { mainnet, PublicClient } from '@lens-protocol/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    getSessionFromStorage: vi.fn(),
    updateCurrentSessionToStorage: vi.fn(),
    localGet: vi.fn(),
    localSet: vi.fn(),
    localRemove: vi.fn(),
}));
vi.mock('@dimensiondev/utils/bom', () => ({
    bom: { localStorage: { getItem: mocks.localGet, setItem: mocks.localSet, removeItem: mocks.localRemove } },
}));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/helpers/updateCurrentSessionToStorage.js', () => ({
    updateCurrentSessionToStorage: mocks.updateCurrentSessionToStorage,
}));

import { FireflyLensSession } from '#/providers/firefly-lens/Session.js';
import { FireflyLensSessionStorageProvider } from '#/providers/firefly-lens/SessionStorageProvider.js';

beforeEach(() => vi.resetAllMocks());

describe('FireflyLensSessionStorageProvider', () => {
    it('resumes the real SDK client using the Firefly credentials namespace', async () => {
        const session = new FireflyLensSession('account', 'fresh-access', 1, 2, 'fresh-refresh', 'account', 'fresh-id');
        const provider = new FireflyLensSessionStorageProvider(mainnet, session);
        const client = PublicClient.create({ environment: mainnet, storage: provider });
        const result = await client.resumeSession();
        expect(result.isOk()).toBe(true);
        if (result.isErr()) throw result.error;
        const credentials = await result.value.getCredentials();
        expect(credentials.unwrapOr(null)).toEqual({
            accessToken: 'fresh-access',
            idToken: 'fresh-id',
            refreshToken: 'fresh-refresh',
        });
        expect(mocks.getSessionFromStorage).not.toHaveBeenCalled();
    });

    it('never resumes the personal Lens credentials when Firefly has no session', async () => {
        mocks.getSessionFromStorage.mockReturnValue(null);
        mocks.localGet.mockReturnValue('personal-account-credentials');
        const provider = new FireflyLensSessionStorageProvider(mainnet);
        const result = await PublicClient.create({ environment: mainnet, storage: provider }).resumeSession();
        expect(result.isErr()).toBe(true);
        expect(mocks.localGet).not.toHaveBeenCalled();
    });

    it('maps SDK writes and removals away from personal Lens storage', () => {
        const provider = new FireflyLensSessionStorageProvider(mainnet);
        const sdkKey = `lens.${mainnet.name}.credentials`;
        provider.setItem(sdkKey, 'malformed');
        expect(mocks.localSet).toHaveBeenCalledWith(provider.sessionKey, 'malformed');
        provider.removeItem(sdkKey);
        expect(mocks.localRemove).not.toHaveBeenCalled();
    });

    it('resumes freshly fetched credentials without a persisted profile', () => {
        mocks.getSessionFromStorage.mockReturnValue(null);
        const session = new FireflyLensSession('account', 'fresh-access', 1, 2, 'fresh-refresh', 'account', 'fresh-id');
        const provider = new FireflyLensSessionStorageProvider(mainnet, session);
        expect(JSON.parse(provider.getItem(provider.sessionKey)!).data).toEqual({
            accessToken: 'fresh-access',
            refreshToken: 'fresh-refresh',
            idToken: 'fresh-id',
        });
        expect(mocks.getSessionFromStorage).not.toHaveBeenCalled();
    });

    it('retains rotated credentials for the seeded session', () => {
        const session = new FireflyLensSession('account', 'old-access', 1, 2, 'old-refresh', 'account', 'old-id');
        const provider = new FireflyLensSessionStorageProvider(mainnet, session);
        const data = { accessToken: 'new-access', refreshToken: 'new-refresh', idToken: 'new-id' };
        provider.setItem(
            provider.sessionKey,
            JSON.stringify({ data, metadata: { createdAt: 1, updatedAt: 2, version: 3 } }),
        );
        expect(JSON.parse(provider.getItem(provider.sessionKey)!).data).toEqual(data);
    });
});

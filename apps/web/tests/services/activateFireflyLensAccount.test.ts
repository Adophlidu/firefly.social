import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fireflyProfile: { profileId: '42', displayName: 'Alice', pfp: 'https://a/p.png' } as {
        profileId: string;
        displayName: string;
        pfp: string;
    } | null,
    lensProfile: null as { profileId: string } | null,
    ensureCreatedFireflyWallet: vi.fn(),
    createLensAccount: vi.fn(),
    buildFireflyLensSessionFromResponse: vi.fn(),
    populateFireflyLensAccount: vi.fn(),
    ensureFireflyLensSessionInStore: vi.fn(),
    getAllConnections: vi.fn(),
}));

vi.mock('#/helpers/ensureCreatedFireflyWallet.js', () => ({
    ensureCreatedFireflyWallet: mocks.ensureCreatedFireflyWallet,
}));
vi.mock('#/providers/firefly/endpoint/getAllConnections.js', () => ({
    getAllConnections: mocks.getAllConnections,
}));
vi.mock('#/providers/firefly/lens-account/createLensAccount.js', () => ({
    createLensAccount: mocks.createLensAccount,
}));
vi.mock('#/providers/firefly-lens/buildFireflyLensSessionFromResponse.js', () => ({
    buildFireflyLensSessionFromResponse: mocks.buildFireflyLensSessionFromResponse,
}));
vi.mock('#/providers/firefly-lens/populateFireflyLensAccount.js', () => ({
    populateFireflyLensAccount: mocks.populateFireflyLensAccount,
}));
vi.mock('#/services/ensureFireflyLensSessionInStore.js', () => ({
    ensureFireflyLensSessionInStore: mocks.ensureFireflyLensSessionInStore,
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => ({ currentProfile: mocks.fireflyProfile }) },
}));
vi.mock('#/store/useProfileStore/useFireflyLensProfileStore.js', () => ({
    useFireflyLensProfileStore: { getState: () => ({ currentProfile: mocks.lensProfile }) },
}));

const { activateFireflyLensAccount } = await import('#/services/activateFireflyLensAccount.js');

beforeEach(() => {
    vi.clearAllMocks();
    mocks.fireflyProfile = { profileId: '42', displayName: 'Alice', pfp: 'https://a/p.png' };
    mocks.lensProfile = null;
    mocks.ensureCreatedFireflyWallet.mockResolvedValue({ address: '0xwallet' });
});

describe('activateFireflyLensAccount', () => {
    test('creates the account with the Firefly profile and stores its session', async () => {
        mocks.createLensAccount.mockResolvedValue({ ok: true });
        mocks.buildFireflyLensSessionFromResponse.mockReturnValue({ token: 't' });

        await activateFireflyLensAccount();

        expect(mocks.createLensAccount).toHaveBeenCalledWith({ name: 'Alice', avatar: 'https://a/p.png' });
        expect(mocks.populateFireflyLensAccount).toHaveBeenCalledWith({ token: 't' });
        expect(mocks.ensureFireflyLensSessionInStore).not.toHaveBeenCalled();
        expect(mocks.getAllConnections).not.toHaveBeenCalled();
    });

    test('a placeholder profile from a restored session reads the name from the connections', async () => {
        mocks.fireflyProfile = { profileId: '', displayName: '', pfp: '' };
        mocks.getAllConnections.mockResolvedValue({
            account: [{ uid: '1269546369', displayName: 'differui', avatar: 'https://a/d.png' }],
        });
        mocks.createLensAccount.mockResolvedValue({ ok: true });
        mocks.buildFireflyLensSessionFromResponse.mockReturnValue({ token: 't' });

        await activateFireflyLensAccount();

        expect(mocks.createLensAccount).toHaveBeenCalledWith({ name: 'differui', avatar: 'https://a/d.png' });
    });

    test('a connection without a name falls back to the uid', async () => {
        mocks.fireflyProfile = { profileId: '', displayName: '', pfp: '' };
        mocks.getAllConnections.mockResolvedValue({ account: [{ uid: '1269546369', displayName: '' }] });
        mocks.createLensAccount.mockResolvedValue({ ok: true });
        mocks.buildFireflyLensSessionFromResponse.mockReturnValue({ token: 't' });

        await activateFireflyLensAccount();

        expect(mocks.createLensAccount).toHaveBeenCalledWith({ name: 'Firefly 1269546369', avatar: undefined });
    });

    test('never creates the account with an empty name', async () => {
        mocks.fireflyProfile = { profileId: '', displayName: '', pfp: '' };
        mocks.getAllConnections.mockResolvedValue({ account: [] });

        await expect(activateFireflyLensAccount()).rejects.toThrow('Failed to resolve the Firefly profile name');
        expect(mocks.createLensAccount).not.toHaveBeenCalled();
    });

    test('an already bound account is recovered instead', async () => {
        mocks.createLensAccount.mockRejectedValue(new Error('already created'));
        mocks.ensureFireflyLensSessionInStore.mockImplementationOnce(async () => {
            mocks.lensProfile = { profileId: '0x01' };
        });

        await expect(activateFireflyLensAccount()).resolves.toBeUndefined();
        expect(mocks.ensureFireflyLensSessionInStore).toHaveBeenCalledTimes(1);
    });

    test('throws the creation error when nothing can be recovered', async () => {
        mocks.createLensAccount.mockRejectedValue(new Error('No evm wallet'));

        await expect(activateFireflyLensAccount()).rejects.toThrow('No evm wallet');
    });

    test('signed out: throws without calling the backend', async () => {
        mocks.fireflyProfile = null;

        await expect(activateFireflyLensAccount()).rejects.toThrow();
        expect(mocks.createLensAccount).not.toHaveBeenCalled();
    });
});

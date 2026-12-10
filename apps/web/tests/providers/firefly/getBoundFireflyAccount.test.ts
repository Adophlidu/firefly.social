import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({
    fetchJson: mocks.fetchJson,
}));

vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://api.firefly.land' },
}));

const { getBoundFireflyAccount, isBoundToDifferentFireflyAccount, resolveCurrentFireflyUid } =
    await import('#/providers/firefly/endpoint/getBoundFireflyAccount.js');

describe('getBoundFireflyAccount', () => {
    beforeEach(() => {
        mocks.fetchJson.mockReset();
    });

    it('returns the bound Firefly account from /v1/user/simpleProfiles', async () => {
        mocks.fetchJson.mockResolvedValueOnce({
            code: 0,
            data: [
                {
                    firefly: {
                        displayName: 'Suji Grokbot',
                        avatar: 'https://media.firefly.land/avatar.webp',
                        profileId: '1895408763',
                    },
                },
            ],
        });

        const result = await getBoundFireflyAccount({ bskyDid: 'did:plc:3prqnzbfhoxet2gk7vjv33is' });

        expect(result).toEqual({
            profileId: '1895408763',
            displayName: 'Suji Grokbot',
            avatar: 'https://media.firefly.land/avatar.webp',
        });
        expect(mocks.fetchJson).toHaveBeenCalledWith(
            'https://api.firefly.land/v1/user/simpleProfiles?bskyDid=did%3Aplc%3A3prqnzbfhoxet2gk7vjv33is',
            expect.objectContaining({ method: 'GET' }),
            { noStrictOK: true },
        );
    });

    it('returns null when firefly is missing or the lookup fails', async () => {
        mocks.fetchJson.mockResolvedValueOnce({ code: 0, data: [{ firefly: null }] });
        await expect(getBoundFireflyAccount({ bskyDid: 'did:plc:unbound' })).resolves.toBeNull();

        mocks.fetchJson.mockRejectedValueOnce(new Error('network error'));
        await expect(getBoundFireflyAccount({ bskyDid: 'did:plc:failed' })).resolves.toBeNull();
    });

    it('rethrows AbortError when cancelled', async () => {
        const abort = new DOMException('Aborted', 'AbortError');
        mocks.fetchJson.mockRejectedValueOnce(abort);

        await expect(getBoundFireflyAccount({ bskyDid: 'did:plc:aborted' })).rejects.toBe(abort);
    });

    it('resolves current Firefly UID and detects conflicts against another Firefly account', () => {
        expect(
            resolveCurrentFireflyUid({ profileId: 'acc-uuid', payload: { uid: '2713988180' } } as never, {
                profileId: 'fallback',
            }),
        ).toBe('2713988180');
        expect(resolveCurrentFireflyUid({ profileId: '2713988180' } as never, null)).toBe('2713988180');

        const bound = { profileId: '1895408763', displayName: 'Suji', avatar: '' };
        expect(isBoundToDifferentFireflyAccount(bound, '2713988180')).toBe(true);
        expect(isBoundToDifferentFireflyAccount(bound, '1895408763')).toBe(false);
        expect(isBoundToDifferentFireflyAccount(bound, null)).toBe(false);
    });
});

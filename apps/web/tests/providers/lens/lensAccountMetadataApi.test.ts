import { afterEach, describe, expect, it, vi } from 'vitest';

import { updateLensAccountMetadata } from '#/providers/lens/lensAccountMetadataApi.js';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    getSessionFromStorage: vi.fn(),
    retryOnAutoRefreshError: vi.fn(),
    uploadJson: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));
vi.mock('#/providers/lens/Grove.js', () => ({
    GroveStorageProvider: { uploadJson: mocks.uploadJson },
}));

function getRequests() {
    return mocks.fetchJson.mock.calls.map((call) => {
        const [url, init] = call as [string, RequestInit];
        return {
            url,
            init,
            body: JSON.parse(init.body as string) as {
                operationName: string;
                variables: Record<string, unknown>;
                query: string;
            },
        };
    });
}

afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
});

describe('lensAccountMetadataApi', () => {
    it('uploads metadata, updates the account, and waits for indexing', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.uploadJson.mockResolvedValue({ uri: 'lens://metadata' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: { value: { __typename: 'SetAccountMetadataResponse', hash: '0xupdate' } },
            })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } });

        await updateLensAccountMetadata({
            displayName: 'Leif',
            bio: 'Builder',
            pfp: 'https://example.com/avatar.png',
            website: 'https://example.com',
            location: 'Earth',
        });

        expect(mocks.uploadJson).toHaveBeenCalledWith({
            $schema: 'https://json-schemas.lens.dev/account/1.0.0.json',
            lens: {
                id: expect.any(String),
                name: 'Leif',
                bio: 'Builder',
                picture: 'https://example.com/avatar.png',
                attributes: [
                    { type: 'String', key: 'website', value: 'https://example.com' },
                    { type: 'String', key: 'location', value: 'Earth' },
                ],
            },
        });
        expect(getRequests().map(({ body }) => [body.operationName, body.variables])).toEqual([
            ['FireflyLensSetAccountMetadata', { request: { metadataUri: 'lens://metadata' } }],
            ['FireflyLensTransactionStatus', { request: { txHash: '0xupdate' } }],
        ]);
        expect(getRequests().map(({ url }) => url)).toEqual([
            'https://api.lens.xyz/graphql',
            'https://api.lens.xyz/graphql',
        ]);
        expect(getRequests().map(({ init }) => init.headers)).toEqual([
            { 'X-Access-Token': 'lens-access-token' },
            { 'X-Access-Token': 'lens-access-token' },
        ]);
    });

    it('retries while the metadata transaction is not indexed', async () => {
        vi.useFakeTimers();
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.uploadJson.mockResolvedValue({ uri: 'lens://metadata' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: { value: { __typename: 'SetAccountMetadataResponse', hash: '0xupdate' } },
            })
            .mockResolvedValueOnce({ data: { value: { __typename: 'PendingTransactionStatus' } } })
            .mockResolvedValueOnce({ data: { value: { __typename: 'FinishedTransactionStatus' } } });

        const result = updateLensAccountMetadata({ displayName: 'Leif' });
        await vi.advanceTimersByTimeAsync(2_000);

        await expect(result).resolves.toBeUndefined();
        expect(mocks.fetchJson).toHaveBeenCalledTimes(3);
    });

    it('surfaces metadata operation and indexing failures', async () => {
        mocks.getSessionFromStorage.mockReturnValue({ token: 'lens-access-token' });
        mocks.uploadJson.mockResolvedValue({ uri: 'lens://metadata' });
        mocks.fetchJson
            .mockResolvedValueOnce({
                data: { value: { __typename: 'TransactionWillFail', reason: 'Metadata update rejected' } },
            })
            .mockResolvedValueOnce({
                data: { value: { __typename: 'SetAccountMetadataResponse', hash: '0xupdate' } },
            })
            .mockResolvedValueOnce({
                data: { value: { __typename: 'FailedTransactionStatus', reason: 'Metadata indexing failed' } },
            });

        await expect(updateLensAccountMetadata({ displayName: 'Leif' })).rejects.toThrow('Metadata update rejected');
        await expect(updateLensAccountMetadata({ displayName: 'Leif' })).rejects.toThrow('Metadata indexing failed');
    });
});

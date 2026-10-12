import { afterEach, describe, expect, it, vi } from 'vitest';

import { LensFrameProvider } from '#/providers/lens/Frame.js';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
    getSessionFromStorage: vi.fn(),
    retryOnAutoRefreshError: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: mocks.getSessionFromStorage }));
vi.mock('#/providers/lens/createLensSessionClient.js', () => ({
    retryOnAutoRefreshError: mocks.retryOnAutoRefreshError,
}));

afterEach(() => {
    vi.clearAllMocks();
});

describe('LensFrameProvider', () => {
    it('signs frame actions directly through Lens GraphQL', async () => {
        mocks.getSessionFromStorage.mockReturnValue({
            profileId: '0x0000000000000000000000000000000000000123',
            token: 'lens-access-token',
            identityToken: 'lens-id-token',
        });
        mocks.fetchJson.mockResolvedValue({
            data: {
                value: {
                    signature: '0xsignature',
                    signedTypedData: {
                        types: { frameData: [{ name: 'postId', type: 'bytes32' }] },
                        domain: { name: 'Lens', chainId: 232, version: '1', verifyingContract: '0xmanager' },
                        value: {
                            specVersion: '1.1.0',
                            url: 'https://example.com/frame',
                            buttonIndex: 1,
                            account: '0x0000000000000000000000000000000000000123',
                            postId: 'post-1',
                            inputText: 'hello',
                            state: 'state',
                            transactionId: '0x0',
                            app: '0xapp',
                            deadline: 123,
                        },
                    },
                },
            },
        });

        const packet = await LensFrameProvider.generateSignaturePacket(
            'post-1',
            'https://example.com/frame',
            1,
            'hello',
            { state: 'state' },
        );

        expect(packet.untrustedData).toMatchObject({ identityToken: 'lens-id-token', postId: 'post-1' });
        expect(packet.trustedData.messageBytes).toBe('0xsignature');
        const [[url, init]] = mocks.fetchJson.mock.calls as [[string, RequestInit]];
        const body = JSON.parse(String(init.body)) as { operationName: string; variables: Record<string, unknown> };
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toEqual({ 'X-Access-Token': 'lens-access-token' });
        expect(body.operationName).toBe('FireflyLensSignFrameAction');
        expect(body.variables).toMatchObject({ request: { post: 'post-1', inputText: 'hello', buttonIndex: 1 } });
    });
});

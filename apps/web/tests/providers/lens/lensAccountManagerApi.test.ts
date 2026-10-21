import { afterEach, describe, expect, it, vi } from 'vitest';

import { addLensAccountManager } from '#/providers/lens/lensAccountManagerApi.js';
import { LensSession } from '#/providers/lens/Session.js';

const mocks = vi.hoisted(() => ({
    fetchJson: vi.fn(),
}));

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson: mocks.fetchJson }));

afterEach(() => {
    vi.clearAllMocks();
});

describe('lensAccountManagerApi', () => {
    it('sends the manager permissions through the authenticated Lens GraphQL session', async () => {
        mocks.fetchJson.mockResolvedValue({
            data: { value: { __typename: 'SponsoredTransactionRequest', reason: 'Sponsored', raw: {} } },
        });

        const session = new LensSession('0xaccount', 'access-token', 0, 1, 'refresh-token', '0xaddress', 'id-token');

        await expect(
            addLensAccountManager(
                {
                    address: '0xmanager',
                    permissions: {
                        canSetMetadataUri: true,
                        canTransferNative: true,
                        canTransferTokens: true,
                        canExecuteTransactions: true,
                    },
                },
                undefined,
                session,
            ),
        ).resolves.toMatchObject({ __typename: 'SponsoredTransactionRequest' });

        const [url, init] = mocks.fetchJson.mock.calls[0] as [string, RequestInit];
        const body = JSON.parse(init.body as string) as { operationName: string; variables: unknown; query: string };
        expect(url).toBe('https://api.lens.xyz/graphql');
        expect(init.headers).toEqual({ 'X-Access-Token': 'access-token' });
        expect(body.operationName).toBe('FireflyLensAddAccountManager');
        expect(body.variables).toEqual({
            request: {
                address: '0xmanager',
                permissions: {
                    canSetMetadataUri: true,
                    canTransferNative: true,
                    canTransferTokens: true,
                    canExecuteTransactions: true,
                },
            },
        });
        expect(body.query).toContain('addAccountManager(request: $request)');
        expect(body.query).toContain('SponsoredTransactionRequest');
        expect(body.query).toContain('SelfFundedTransactionRequest');
    });
});

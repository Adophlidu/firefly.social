import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getTakeLiveBadge } from '#/services/getTakeLiveBadge.js';

const mocks = vi.hoisted(() => ({
    queryClient: { current: null as unknown },
    getWalletProfilesByLensAccounts: vi.fn(),
    getPredictionPortfolio: vi.fn(),
    getPositionsV3: vi.fn(),
    postHyperliquidInfo: vi.fn(),
    getMultiChainTokenList: vi.fn(),
}));

vi.mock('#/configs/queryClient.js', () => ({
    get queryClient() {
        return mocks.queryClient.current;
    },
}));
vi.mock('#/providers/firefly/endpoint/getWalletProfilesByLensAccounts.js', () => ({
    getWalletProfilesByLensAccounts: mocks.getWalletProfilesByLensAccounts,
}));
vi.mock('#/providers/firefly/prediction/getPredictionPortfolio.js', () => ({
    getPredictionPortfolio: mocks.getPredictionPortfolio,
}));
vi.mock('#/providers/firefly/prediction/getPositionsV3.js', () => ({ getPositionsV3: mocks.getPositionsV3 }));
vi.mock('#/services/postHyperliquidInfo.js', () => ({ postHyperliquidInfo: mocks.postHyperliquidInfo }));
vi.mock('#/providers/firefly/endpoint/getMultiChainTokenList.js', () => ({
    getMultiChainTokenList: mocks.getMultiChainTokenList,
}));

const AUTHORS = Array.from({ length: 10 }, (_, i) => `0x${String(i).repeat(40)}`);
const evmOf = (author: string) => `0xe${author.slice(3)}`;

describe('getTakeLiveBadge', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.queryClient.current = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        mocks.getWalletProfilesByLensAccounts.mockImplementation(async (accounts: string[]) =>
            Object.fromEntries(
                accounts.map((account) => [
                    account,
                    // The last author has no Firefly wallet.
                    account === AUTHORS[9]
                        ? null
                        : {
                              walletProfiles: [{ address: evmOf(account), dataSource: 'privy' }],
                              solanaWalletProfiles: [],
                          },
                ]),
            ),
        );
    });

    it('a page of 20 perps Takes by 10 authors: one wallet request, one clearinghouse read per author', async () => {
        mocks.postHyperliquidInfo.mockImplementation(async ({ user }: { user: string }) => ({
            assetPositions:
                user === evmOf(AUTHORS[0])
                    ? [{ position: { coin: 'BTC', szi: '0.1', positionValue: '7000', leverage: { value: 10 } } }]
                    : [],
        }));

        const results = await Promise.all(
            [...AUTHORS, ...AUTHORS].map((author) => getTakeLiveBadge(author, { family: 'perps', coin: 'BTC' })),
        );

        expect(mocks.getWalletProfilesByLensAccounts).toHaveBeenCalledTimes(1);
        expect(mocks.postHyperliquidInfo).toHaveBeenCalledTimes(9);
        expect(results[0]).toEqual({
            status: 'loaded',
            data: { family: 'perps', position: { side: 'long', leverage: 10, value: 7000 } },
        });
        expect(results[1]).toEqual({ status: 'loaded', data: null });
        expect(results[9]).toEqual({ status: 'no-wallet' });
    });

    it('prediction Takes batch the proxy lookup and read positions per proxy', async () => {
        mocks.getPredictionPortfolio.mockImplementation(async (wallets: string[]) => ({
            result: wallets.map((wallet) => ({ platform: 'polymarket', wallet, proxy: `${wallet}p` })),
        }));
        mocks.getPositionsV3.mockResolvedValue({
            positions: [
                { eventId: '1', outcome: 'Over', outcomeIndex: 0, currentValue: 50, conditionId: 'a' },
                { eventId: '1', outcome: 'ENG', outcomeIndex: 1, currentValue: 100, conditionId: 'b' },
            ],
            nextCursor: null,
        });

        const results = await Promise.all(
            AUTHORS.map((author) => getTakeLiveBadge(author, { family: 'polymarket', eventId: '1' })),
        );

        expect(mocks.getWalletProfilesByLensAccounts).toHaveBeenCalledTimes(1);
        expect(mocks.getPredictionPortfolio).toHaveBeenCalledTimes(1);
        expect(mocks.getPositionsV3).toHaveBeenCalledTimes(9);
        expect(mocks.getPositionsV3).toHaveBeenCalledWith(
            expect.objectContaining({ eventId: '1', sortBy: 'CURRENT_VALUE', excludeRedeemable: true }),
        );
        const first = results[0];
        expect(
            first.status === 'loaded' && first.data?.family === 'polymarket' && first.data.positions[0].outcome,
        ).toBe('ENG');
    });

    it('token Takes read every author in one muti-chain request', async () => {
        mocks.getMultiChainTokenList.mockResolvedValue([
            {
                chainIndex: '1',
                address: evmOf(AUTHORS[0]),
                tokenAddress: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
                symbol: 'ETH',
                balance: '2',
                tokenPrice: '2400',
            },
        ]);

        const results = await Promise.all(
            AUTHORS.map((author) => getTakeLiveBadge(author, { family: 'token', chainId: 1, address: null })),
        );

        expect(mocks.getMultiChainTokenList).toHaveBeenCalledTimes(1);
        expect(results[0]).toEqual({
            status: 'loaded',
            data: { family: 'token', holding: { amount: '2', symbol: 'ETH', usdValue: 4800 } },
        });
        expect(results[1]).toEqual({ status: 'loaded', data: null });
    });
});

import { NetworkType } from '@dimensiondev/enums';
import { afterEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    getPrivyUser: vi.fn(),
    createPrivyWallet: vi.fn(),
    session: { current: { profileId: 'account-a' } as { profileId: string } | null },
}));

vi.mock('#/configs/queryClient.js', async () => {
    const { QueryClient } = await import('@tanstack/react-query');
    return { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) };
});
vi.mock('#/providers/firefly/endpoint/getPrivyUser.js', () => ({ getPrivyUser: mocks.getPrivyUser }));
vi.mock('#/providers/firefly/endpoint/createPrivyWallet.js', () => ({ createPrivyWallet: mocks.createPrivyWallet }));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: {
        get session() {
            return mocks.session.current;
        },
    },
}));
vi.mock('#/providers/firefly/endpoint/getAllConnectionsFormatted.js', () => ({
    getAllConnectionsFormatted: vi.fn(async () => ({ connected: [] })),
}));

import { queryClient } from '#/configs/queryClient.js';
import { ensureCreatedFireflyWallet } from '#/helpers/ensureCreatedFireflyWallet.js';
import { cancelAndRemoveFollowingQueries } from '#/helpers/followingQueryKeys.js';
import { ensureMyPrivyWallets, queryMyPrivyWallets } from '#/helpers/queryMyPrivyWallets.js';

const EVM = '0x9B30000000000000000000000000000000000001';
const SOLANA = 'A4Vemj1111111111111111111111111111111111111';

function privyUser(...wallets: Array<['ethereum' | 'solana', string]>) {
    return {
        id: 'did:privy:user',
        linked_accounts: wallets.map(([chain_type, address]) => ({
            type: 'wallet',
            connector_type: 'embedded',
            chain_type,
            address,
        })),
    };
}

const CREATED = {
    accountId: 'account',
    userId: 'user',
    createAt: 0,
    wallets: [
        { publicAddress: EVM, chain: NetworkType.Ethereum, verified_at: 0 },
        { publicAddress: SOLANA, chain: NetworkType.Solana, verified_at: 0 },
    ],
};

afterEach(() => {
    queryClient.clear();
    vi.clearAllMocks();
    mocks.session.current = { profileId: 'account-a' };
});

describe('ensureMyPrivyWallets', () => {
    test('returns the existing wallets without creating any', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser(['ethereum', EVM], ['solana', SOLANA]));

        await expect(ensureMyPrivyWallets()).resolves.toEqual({ evm: EVM, solana: SOLANA });
        expect(mocks.createPrivyWallet).not.toHaveBeenCalled();
    });

    test('creates the wallets when the account has none and keeps them as the lookup data', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser());
        mocks.createPrivyWallet.mockResolvedValue(CREATED);

        await expect(ensureMyPrivyWallets()).resolves.toEqual({ evm: EVM, solana: SOLANA });
        expect(queryClient.getQueryData(queryMyPrivyWallets.queryKey)).toEqual({ evm: EVM, solana: SOLANA });
    });

    test('creates the wallets when only one chain has one', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser(['ethereum', EVM]));
        mocks.createPrivyWallet.mockResolvedValue(CREATED);

        await expect(ensureMyPrivyWallets()).resolves.toEqual({ evm: EVM, solana: SOLANA });
        expect(mocks.createPrivyWallet).toHaveBeenCalledOnce();
    });

    test('creates the wallets for an account without a Privy user yet', async () => {
        // getPrivyUser maps the backend's "no Privy user" error to null.
        mocks.getPrivyUser.mockResolvedValue(null);
        mocks.createPrivyWallet.mockResolvedValue(CREATED);

        await expect(ensureMyPrivyWallets()).resolves.toEqual({ evm: EVM, solana: SOLANA });
    });

    test('keeps a wallet the lookup found when the creation returns nothing', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser(['ethereum', EVM]));
        mocks.createPrivyWallet.mockResolvedValue(null);

        await expect(ensureMyPrivyWallets()).resolves.toEqual({ evm: EVM, solana: null });
    });

    test('does not cache an incomplete creation', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser());
        mocks.createPrivyWallet.mockResolvedValue({ ...CREATED, wallets: [CREATED.wallets[0]] });

        await expect(ensureMyPrivyWallets()).resolves.toEqual({ evm: EVM, solana: null });
        expect(queryClient.getQueryData(queryMyPrivyWallets.queryKey)).toEqual({ evm: null, solana: null });
    });

    test('does not cache wallets created for an account that switched away meanwhile', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser());
        mocks.createPrivyWallet.mockImplementation(async () => {
            mocks.session.current = { profileId: 'account-b' };
            return CREATED;
        });

        await ensureMyPrivyWallets();

        expect(queryClient.getQueryData(queryMyPrivyWallets.queryKey)).toEqual({ evm: null, solana: null });
    });

    test('fails without creating when the lookup itself fails', async () => {
        mocks.getPrivyUser.mockRejectedValue(new Error('lookup failed'));

        await expect(ensureMyPrivyWallets()).rejects.toThrow('lookup failed');
        expect(mocks.createPrivyWallet).not.toHaveBeenCalled();
    });
});

describe('ensureCreatedFireflyWallet', () => {
    test('picks the wallet of the requested platform', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser(['ethereum', EVM], ['solana', SOLANA]));

        await expect(ensureCreatedFireflyWallet()).resolves.toEqual({ platform: 'eth', address: EVM });
        await expect(ensureCreatedFireflyWallet('solana')).resolves.toEqual({ platform: 'solana', address: SOLANA });
    });

    test('is undefined when no wallet could be created', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser());
        mocks.createPrivyWallet.mockResolvedValue(null);

        await expect(ensureCreatedFireflyWallet()).resolves.toBeUndefined();
    });
});

describe('queryMyPrivyWallets', () => {
    test('is dropped when the Firefly account switches', async () => {
        mocks.getPrivyUser.mockResolvedValue(privyUser(['ethereum', EVM], ['solana', SOLANA]));
        await queryClient.fetchQuery(queryMyPrivyWallets);

        await cancelAndRemoveFollowingQueries(queryClient);

        expect(queryClient.getQueryData(queryMyPrivyWallets.queryKey)).toBeUndefined();
    });
});

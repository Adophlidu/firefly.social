import type { Connector } from 'wagmi';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { mockWagmiConfig, getEthereumBlockHash, getWalletClientRequired, addVerifiedAddress, getSessions } = vi.hoisted(
    () => ({
        mockWagmiConfig: { id: 'mock-wagmi-config' },
        getEthereumBlockHash: vi.fn(async () => '0xblockhash'),
        getWalletClientRequired: vi.fn(),
        addVerifiedAddress: vi.fn(async () => ({})),
        getSessions: vi.fn(() => [{ profileId: '12345' }]),
    }),
);

vi.mock('#/configs/wagmiClient.js', () => ({
    wagmiConfig: mockWagmiConfig,
}));

vi.mock('#/providers/farcaster/getBlockHash.js', () => ({
    getEthereumBlockHash,
    getSolanaBlockHash: vi.fn(),
}));

vi.mock('#/helpers/getWalletClientRequired.js', () => ({
    getWalletClientRequired,
}));

vi.mock('#/providers/farcaster/addVerifiedAddress.js', () => ({
    addVerifiedAddress,
}));

vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionsFromStorageBySource: getSessions,
}));

vi.mock('#/providers/solana/getWalletAdapter.js', () => ({
    getWalletAdaptorRequired: vi.fn(),
}));

const { verifyEthereumAddress } = await import('#/providers/farcaster/verifyAddress.js');

const ACCOUNT = '0xAbCdEf0123456789aBcDeF0123456789AbCdEf01' as const;

beforeEach(() => {
    vi.clearAllMocks();
    getWalletClientRequired.mockResolvedValue({
        account: { address: ACCOUNT },
        signTypedData: vi.fn(async () => '0xsig'),
    });
});

describe('verifyEthereumAddress', () => {
    test('forwards both account and connector to getWalletClientRequired', async () => {
        const connector = { id: 'walletConnect', uid: 'wc-1' } as unknown as Connector;

        const result = await verifyEthereumAddress('12345', ACCOUNT, connector);

        expect(getWalletClientRequired).toHaveBeenCalledWith(
            mockWagmiConfig,
            { account: ACCOUNT, connector },
            expect.objectContaining({ origin: expect.anything() }),
        );
        expect(addVerifiedAddress).toHaveBeenCalledWith(
            expect.objectContaining({
                address: ACCOUNT.toLowerCase(),
                blockHash: '0xblockhash',
                signature: '0xsig',
            }),
            { profileId: '12345' },
        );
        expect(result).toBe(ACCOUNT.toLowerCase());
    });

    test('passes only account when connector is omitted', async () => {
        await verifyEthereumAddress('12345', ACCOUNT);

        expect(getWalletClientRequired).toHaveBeenCalledWith(mockWagmiConfig, { account: ACCOUNT }, expect.anything());
    });

    test('passes undefined clientParameters when neither account nor connector is supplied', async () => {
        await verifyEthereumAddress('12345');

        expect(getWalletClientRequired).toHaveBeenCalledWith(mockWagmiConfig, undefined, expect.anything());
    });
});

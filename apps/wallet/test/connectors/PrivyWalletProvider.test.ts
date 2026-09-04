import { UserRejectionError } from '@dimensiondev/utils/error';
import type { Chain } from 'viem';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FireflyApiError } from '../../src/constants/error.js';
import { PrivyWalletProvider } from '../../src/connectors/PrivyWalletProvider.js';
import { chainIdAtom, evmWalletAddressAtom } from '../../src/store/embeddedWallets.js';

const mocks = vi.hoisted(() => ({
    sendEvmTransaction: vi.fn(),
    withPinCodeCheck: vi.fn(),
    createPublicClient: vi.fn(),
    getTransactionCount: vi.fn(),
    storeValues: new Map<unknown, unknown>(),
}));

vi.mock('viem', async (importOriginal) => ({
    ...(await importOriginal<typeof import('viem')>()),
    createPublicClient: mocks.createPublicClient,
}));
vi.mock('#/store/privyWalletApiAtom.js', () => ({
    getPrivyWalletApi: () => ({ sendEvmTransaction: mocks.sendEvmTransaction }),
}));
vi.mock('#/helpers/withPinCodeCheck.js', () => ({
    withPinCodeCheck: mocks.withPinCodeCheck,
}));
vi.mock('#/helpers/evm/tokenApprovalSession.js', () => ({
    tryParseErc20ApproveSession: () => null,
    tryParseTokenApprovalTypedData: () => null,
}));
vi.mock('#/components/TokenApproveFlow/TokenApproveFlowModal.js', () => ({
    TokenApproveFlowModal: { call: vi.fn() },
}));
vi.mock('#/lib/EventEmitter.js', () => ({
    BrowserEventEmitter: class {
        emit = vi.fn();
    },
}));
vi.mock('#/lib/Logger.js', () => ({
    logger: { error: vi.fn() },
}));
vi.mock('#/store/embeddedWallets.js', () => ({
    chainIdAtom: { key: 'chainIdAtom' },
    evmRpcRequestContextAtom: { key: 'evmRpcRequestContextAtom' },
    evmWalletAddressAtom: { key: 'evmWalletAddressAtom' },
}));
vi.mock('#/store/index.js', () => ({
    store: {
        get: (atom: unknown) => mocks.storeValues.get(atom),
        set: vi.fn(),
        sub: vi.fn(),
    },
}));

const walletAddress = '0x1111111111111111111111111111111111111111';
const fakeChains = [{ id: 1 }] as unknown as readonly Chain[];

function createProvider(options: { attachChains?: boolean } = {}) {
    const provider = new PrivyWalletProvider();
    if (options.attachChains !== false) provider.attachWagmiChains(fakeChains);
    return provider;
}

function sendTransaction(provider: PrivyWalletProvider) {
    return provider.request({
        method: 'eth_sendTransaction',
        params: [{ from: walletAddress, to: '0x2222222222222222222222222222222222222222', value: '0x0' }],
    });
}

async function catchSendError(options: { attachChains?: boolean } = {}) {
    try {
        await sendTransaction(createProvider(options));
    } catch (error) {
        return error;
    }
    throw new Error('expected eth_sendTransaction to reject');
}

beforeEach(() => {
    mocks.sendEvmTransaction.mockReset().mockResolvedValue({ hash: '0xhash' });
    mocks.withPinCodeCheck.mockReset();
    mocks.withPinCodeCheck.mockImplementation((callback: (pinCode?: string) => Promise<unknown>) => callback());
    mocks.createPublicClient.mockReset().mockReturnValue({ getTransactionCount: mocks.getTransactionCount });
    mocks.getTransactionCount.mockReset().mockResolvedValue(7);
    mocks.storeValues.clear();
    mocks.storeValues.set(chainIdAtom, 1);
    mocks.storeValues.set(evmWalletAddressAtom, walletAddress);
});

describe('PrivyWalletProvider eth_sendTransaction error propagation', () => {
    it('propagates backend relay errors (e.g. nonce too low) with their original message', async () => {
        mocks.sendEvmTransaction.mockRejectedValue(
            new FireflyApiError('Firefly API error: [2658] tx: 14 state: 15 nonce too low', 2658),
        );

        const error = await catchSendError();

        expect(error).toBeInstanceOf(FireflyApiError);
        expect((error as FireflyApiError).code).toBe(2658);
        expect((error as Error).message).toMatch(/nonce too low/);
        expect((error as Error).message).not.toBe('User rejected the request.');
    });

    it('propagates pin-code rejections as user rejections', async () => {
        mocks.withPinCodeCheck.mockRejectedValue(new UserRejectionError('Pin code entry was cancelled'));

        const error = await catchSendError();

        expect(error).toBeInstanceOf(UserRejectionError);
        expect((error as Error).message).toBe('Pin code entry was cancelled');
    });

    it('wraps non-Error rejections without relabeling them as user rejection', async () => {
        mocks.sendEvmTransaction.mockRejectedValue('relay: nonce too low');

        const error = await catchSendError();

        expect(error).toBeInstanceOf(Error);
        expect((error as Error).message).toBe('relay: nonce too low');
        expect((error as Error).message).not.toBe('User rejected the request.');
    });
});

describe('PrivyWalletProvider client-side pending nonce', () => {
    it('resolves the pending nonce and sends it with the transaction', async () => {
        const hash = await sendTransaction(createProvider());

        expect(mocks.createPublicClient).toHaveBeenCalledWith(
            expect.objectContaining({ chain: expect.objectContaining({ id: 1 }) }),
        );
        expect(mocks.getTransactionCount).toHaveBeenCalledWith({ address: walletAddress, blockTag: 'pending' });
        expect(mocks.sendEvmTransaction).toHaveBeenCalledWith(
            expect.objectContaining({
                transaction: expect.objectContaining({ nonce: 7 }),
            }),
        );
        expect(hash).toBe('0xhash');
    });

    it('defaults a missing from to the connected wallet address', async () => {
        await createProvider().request({
            method: 'eth_sendTransaction',
            params: [{ to: '0x2222222222222222222222222222222222222222', value: '0x0' }],
        });

        expect(mocks.sendEvmTransaction.mock.calls[0]?.[0]?.transaction.from).toBe(walletAddress);
    });

    it('omits the nonce when no wagmi chains are attached yet (fail-open)', async () => {
        await sendTransaction(createProvider({ attachChains: false }));

        expect(mocks.createPublicClient).not.toHaveBeenCalled();
        expect(mocks.sendEvmTransaction.mock.calls[0]?.[0]?.transaction).not.toHaveProperty('nonce');
    });

    it('omits the nonce when the chain is not in the wallet chain list (fail-open)', async () => {
        const provider = createProvider({ attachChains: false });
        provider.attachWagmiChains([]);
        await sendTransaction(provider);

        expect(mocks.createPublicClient).not.toHaveBeenCalled();
        expect(mocks.sendEvmTransaction.mock.calls[0]?.[0]?.transaction).not.toHaveProperty('nonce');
    });

    it('omits the nonce and still sends when the RPC lookup fails (fail-open)', async () => {
        mocks.getTransactionCount.mockRejectedValue(new Error('rpc down'));

        await sendTransaction(createProvider());

        expect(mocks.sendEvmTransaction.mock.calls[0]?.[0]?.transaction).not.toHaveProperty('nonce');
        expect(mocks.sendEvmTransaction).toHaveBeenCalledTimes(1);
    });
});

describe('PrivyWalletProvider send serialization', () => {
    it('resolves the second send nonce only after the first send is submitted', async () => {
        mocks.getTransactionCount.mockResolvedValueOnce(7).mockResolvedValueOnce(8);
        const provider = createProvider();

        await Promise.all([sendTransaction(provider), sendTransaction(provider)]);

        // Distinct nonces per send…
        expect(mocks.sendEvmTransaction.mock.calls[0]?.[0]?.transaction.nonce).toBe(7);
        expect(mocks.sendEvmTransaction.mock.calls[1]?.[0]?.transaction.nonce).toBe(8);
        // …because the second lookup waits for the first submission.
        expect(mocks.getTransactionCount.mock.invocationCallOrder[1]).toBeGreaterThan(
            mocks.sendEvmTransaction.mock.invocationCallOrder[0]!,
        );
    });

    it('keeps the queue usable after a failed send', async () => {
        mocks.sendEvmTransaction.mockRejectedValueOnce(new Error('relay down')).mockResolvedValue({ hash: '0xhash' });
        const provider = createProvider();

        await expect(sendTransaction(provider)).rejects.toThrow('relay down');
        await expect(sendTransaction(provider)).resolves.toBe('0xhash');
    });
});

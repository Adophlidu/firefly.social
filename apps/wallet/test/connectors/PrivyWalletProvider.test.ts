import { UserRejectionError } from '@dimensiondev/utils/error';
import { type Chain, encodeFunctionData, erc20Abi, parseAbiItem, zeroAddress } from 'viem';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { EvmProviderRpcError, FireflyApiError } from '../../src/constants/error.js';
import { PrivyWalletProvider } from '../../src/connectors/PrivyWalletProvider.js';
import { chainIdAtom, evmRpcRequestContextAtom, evmWalletAddressAtom } from '../../src/store/embeddedWallets.js';

const mocks = vi.hoisted(() => ({
    sendEvmTransaction: vi.fn(),
    signEip712TypedData: vi.fn(),
    withPinCodeCheck: vi.fn(),
    reviewSignRequest: vi.fn(),
    createPublicClient: vi.fn(),
    getTransactionCount: vi.fn(),
    storeValues: new Map<unknown, unknown>(),
    tryParseErc20ApproveSession: vi.fn(),
    tryParseTokenApprovalTypedData: vi.fn(),
    tokenApproveFlowModalCall: vi.fn(),
    hostTransactionReviewModalCall: vi.fn(),
    tryFreeGasTransaction: vi.fn(),
}));

vi.mock('viem', async (importOriginal) => ({
    ...(await importOriginal<typeof import('viem')>()),
    createPublicClient: mocks.createPublicClient,
}));
vi.mock('#/store/privyWalletApiAtom.js', () => ({
    getPrivyWalletApi: () => ({
        sendEvmTransaction: mocks.sendEvmTransaction,
        signEip712TypedData: mocks.signEip712TypedData,
    }),
}));
vi.mock('#/helpers/withPinCodeCheck.js', () => ({
    withPinCodeCheck: mocks.withPinCodeCheck,
}));
vi.mock('#/helpers/evm/tokenApprovalSession.js', () => ({
    tryParseErc20ApproveSession: mocks.tryParseErc20ApproveSession,
    tryParseTokenApprovalTypedData: mocks.tryParseTokenApprovalTypedData,
}));
vi.mock('#/helpers/freeGas/tryFreeGasTransaction.js', () => ({
    tryFreeGasTransaction: mocks.tryFreeGasTransaction,
}));
vi.mock('#/components/TokenApproveFlow/TokenApproveFlowModal.js', () => ({
    TokenApproveFlowModal: { call: mocks.tokenApproveFlowModalCall },
}));
vi.mock('#/components/TokenApproveFlow/HostTransactionReviewModal.js', () => ({
    HostTransactionReviewModal: { call: mocks.hostTransactionReviewModalCall },
}));
vi.mock('#/components/SignRequestReview/SignRequestReviewModal.js', () => ({
    reviewSignRequest: mocks.reviewSignRequest,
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
    mocks.signEip712TypedData.mockReset().mockResolvedValue({ signature: '0xsig' });
    mocks.withPinCodeCheck.mockReset();
    mocks.reviewSignRequest.mockReset().mockResolvedValue(undefined);
    mocks.withPinCodeCheck.mockImplementation((callback: (pinCode?: string) => Promise<unknown>) => callback());
    mocks.createPublicClient.mockReset().mockReturnValue({ getTransactionCount: mocks.getTransactionCount });
    mocks.getTransactionCount.mockReset().mockResolvedValue(7);
    mocks.tryParseErc20ApproveSession.mockReset().mockReturnValue(null);
    mocks.tryParseTokenApprovalTypedData.mockReset().mockReturnValue(null);
    mocks.tokenApproveFlowModalCall.mockReset();
    mocks.hostTransactionReviewModalCall.mockReset();
    mocks.tryFreeGasTransaction.mockReset().mockResolvedValue({ type: 'fallback' });
    mocks.storeValues.clear();
    mocks.storeValues.set(chainIdAtom, 1);
    mocks.storeValues.set(evmWalletAddressAtom, walletAddress);
    mocks.storeValues.set(evmRpcRequestContextAtom, null);
});

async function catchRequestError(request: Promise<unknown>) {
    try {
        await request;
    } catch (error) {
        return error;
    }
    throw new Error('expected the request to reject');
}

describe('PrivyWalletProvider chain id consistency', () => {
    it('rejects eth_sendTransaction bound to another chain with EIP-1193 code 4901', async () => {
        const error = await catchRequestError(
            createProvider().request({
                method: 'eth_sendTransaction',
                params: [{ from: walletAddress, to: '0x2222222222222222222222222222222222222222', chainId: '0x89' }],
            }),
        );

        expect(error).toBeInstanceOf(EvmProviderRpcError);
        expect((error as EvmProviderRpcError).code).toBe(4901);
        expect(mocks.sendEvmTransaction).not.toHaveBeenCalled();
    });

    it('sends eth_sendTransaction that names the active chain', async () => {
        await createProvider().request({
            method: 'eth_sendTransaction',
            params: [{ from: walletAddress, to: '0x2222222222222222222222222222222222222222', chainId: '0x1' }],
        });

        expect(mocks.sendEvmTransaction).toHaveBeenCalledTimes(1);
    });

    it('rejects a permit whose domain.chainId differs from the active chain before any review', async () => {
        mocks.tryParseTokenApprovalTypedData.mockReturnValue({ kind: 'eip2612Permit', chainId: 137 });

        const error = await catchRequestError(
            createProvider().request({ method: 'eth_signTypedData_v4', params: [walletAddress, '{}'] }),
        );

        expect((error as EvmProviderRpcError).code).toBe(4901);
        expect(mocks.tokenApproveFlowModalCall).not.toHaveBeenCalled();
        expect(mocks.signEip712TypedData).not.toHaveBeenCalled();
    });

    it('rejects wallet_switchEthereumChain for a chain outside the wallet list with code 4902', async () => {
        const error = await catchRequestError(
            createProvider().request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x89' }] }),
        );

        expect(error).toBeInstanceOf(EvmProviderRpcError);
        expect((error as EvmProviderRpcError).code).toBe(4902);
    });

    it('switches to a chain in the wallet list', async () => {
        await expect(
            createProvider().request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x1' }] }),
        ).resolves.toBeNull();
    });
});

describe('PrivyWalletProvider host-relayed gas sponsoring', () => {
    const token = '0x2222222222222222222222222222222222222222';
    const spender = '0x3333333333333333333333333333333333333333';
    const approveData = encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [spender, 100n] });
    const reviewedApproveData = encodeFunctionData({ abi: erc20Abi, functionName: 'approve', args: [spender, 5n] });
    const transferData = encodeFunctionData({ abi: erc20Abi, functionName: 'transfer', args: [spender, 5n] });
    const redPacketData = encodeFunctionData({
        abi: [
            parseAbiItem(
                'function create_red_packet(address, uint256, bool, uint256, bytes32, string, string, uint256, address, uint256) payable',
            ),
        ],
        args: [spender, 3n, true, 86400n, `0x${'00'.repeat(32)}`, 'hi', 'alice', 0n, zeroAddress, 10n ** 18n],
    });

    function sendFromHost(data: `0x${string}`) {
        mocks.storeValues.set(evmRpcRequestContextAtom, { requestOrigin: 'dapp.example' });
        return createProvider().request({
            method: 'eth_sendTransaction',
            params: [{ from: walletAddress, to: token, data, value: '0x0' }],
        });
    }

    it('reviews an approval and sponsors the calldata the review returned', async () => {
        mocks.tryParseErc20ApproveSession.mockReturnValue({ kind: 'erc20Approve', tokenAddress: token, spender });
        mocks.tokenApproveFlowModalCall.mockResolvedValue({
            accepted: true,
            kind: 'erc20Approve',
            calldata: reviewedApproveData,
        });
        mocks.tryFreeGasTransaction.mockResolvedValue({ type: 'free-gas', hash: '0xsponsored' });

        await expect(sendFromHost(approveData)).resolves.toBe('0xsponsored');

        expect(mocks.tryFreeGasTransaction).toHaveBeenCalledWith(
            expect.objectContaining({ chainId: 1, txType: 'token_approve', to: token, data: reviewedApproveData }),
        );
        expect(mocks.tokenApproveFlowModalCall.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.tryFreeGasTransaction.mock.invocationCallOrder[0]!,
        );
        expect(mocks.hostTransactionReviewModalCall).not.toHaveBeenCalled();
        expect(mocks.sendEvmTransaction).not.toHaveBeenCalled();
    });

    it('never reaches the relay when the approval review is declined', async () => {
        mocks.tryParseErc20ApproveSession.mockReturnValue({ kind: 'erc20Approve', tokenAddress: token, spender });
        mocks.tokenApproveFlowModalCall.mockResolvedValue({ accepted: false });

        await expect(sendFromHost(approveData)).rejects.toBeInstanceOf(UserRejectionError);

        expect(mocks.tryFreeGasTransaction).not.toHaveBeenCalled();
        expect(mocks.sendEvmTransaction).not.toHaveBeenCalled();
    });

    it('confirms a transfer with the requesting origin before sponsoring it', async () => {
        mocks.hostTransactionReviewModalCall.mockResolvedValue(true);
        mocks.tryFreeGasTransaction.mockResolvedValue({ type: 'free-gas', hash: '0xsponsored' });

        await expect(sendFromHost(transferData)).resolves.toBe('0xsponsored');

        expect(mocks.hostTransactionReviewModalCall).toHaveBeenCalledWith(
            expect.objectContaining({
                txType: 'token_transfer',
                to: token,
                data: transferData,
                requestOrigin: 'dapp.example',
            }),
        );
        expect(mocks.hostTransactionReviewModalCall.mock.invocationCallOrder[0]).toBeLessThan(
            mocks.tryFreeGasTransaction.mock.invocationCallOrder[0]!,
        );
        expect(mocks.hostTransactionReviewModalCall).toHaveBeenCalledTimes(1);
        expect(mocks.reviewSignRequest).not.toHaveBeenCalled();
    });

    it('never reaches the relay when the transfer confirmation is declined', async () => {
        mocks.hostTransactionReviewModalCall.mockResolvedValue(false);

        await expect(sendFromHost(transferData)).rejects.toBeInstanceOf(UserRejectionError);

        expect(mocks.reviewSignRequest).not.toHaveBeenCalled();
        expect(mocks.tryFreeGasTransaction).not.toHaveBeenCalled();
        expect(mocks.sendEvmTransaction).not.toHaveBeenCalled();
    });

    it('shows exactly one review for a host red packet', async () => {
        mocks.hostTransactionReviewModalCall.mockResolvedValue(true);
        mocks.tryFreeGasTransaction.mockResolvedValue({ type: 'free-gas', hash: '0xsponsored' });

        await expect(sendFromHost(redPacketData)).resolves.toBe('0xsponsored');

        expect(mocks.reviewSignRequest).not.toHaveBeenCalled();
        expect(mocks.hostTransactionReviewModalCall).toHaveBeenCalledTimes(1);
        expect(mocks.hostTransactionReviewModalCall).toHaveBeenCalledWith(
            expect.objectContaining({ txType: 'redpacket_send', data: redPacketData, requestOrigin: 'dapp.example' }),
        );
    });

    it('never reaches the relay when the red packet confirmation is declined', async () => {
        mocks.hostTransactionReviewModalCall.mockResolvedValue(false);

        await expect(sendFromHost(redPacketData)).rejects.toBeInstanceOf(UserRejectionError);

        expect(mocks.reviewSignRequest).not.toHaveBeenCalled();
        expect(mocks.tryFreeGasTransaction).not.toHaveBeenCalled();
        expect(mocks.sendEvmTransaction).not.toHaveBeenCalled();
    });

    it('still shows the generic review for a host transaction that is not transfer/approve/red packet', async () => {
        await expect(sendFromHost('0xdeadbeef')).resolves.toBe('0xhash');

        expect(mocks.reviewSignRequest).toHaveBeenCalledTimes(1);
        expect(mocks.reviewSignRequest).toHaveBeenCalledWith(expect.anything(), 'dapp.example');
        expect(mocks.hostTransactionReviewModalCall).not.toHaveBeenCalled();
        expect(mocks.tryFreeGasTransaction).not.toHaveBeenCalled();
    });

    it('falls back to the normal send when sponsoring is unavailable', async () => {
        mocks.hostTransactionReviewModalCall.mockResolvedValue(true);
        mocks.tryFreeGasTransaction.mockResolvedValue({ type: 'fallback' });

        await expect(sendFromHost(transferData)).resolves.toBe('0xhash');

        expect(mocks.sendEvmTransaction).toHaveBeenCalledTimes(1);
    });

    it('does not fall back to a paid send when the sponsored submit rejects', async () => {
        mocks.hostTransactionReviewModalCall.mockResolvedValue(true);
        mocks.tryFreeGasTransaction.mockRejectedValue(new Error('operation was aborted due to timeout'));

        await expect(sendFromHost(transferData)).rejects.toThrow('operation was aborted due to timeout');

        expect(mocks.sendEvmTransaction).not.toHaveBeenCalled();
    });

    it('leaves in-wallet transfers alone (no host context)', async () => {
        await createProvider().request({
            method: 'eth_sendTransaction',
            params: [{ from: walletAddress, to: token, data: transferData, value: '0x0' }],
        });

        expect(mocks.reviewSignRequest).toHaveBeenCalledTimes(1);
        expect(mocks.hostTransactionReviewModalCall).not.toHaveBeenCalled();
        expect(mocks.tryFreeGasTransaction).not.toHaveBeenCalled();
        expect(mocks.sendEvmTransaction).toHaveBeenCalledTimes(1);
    });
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

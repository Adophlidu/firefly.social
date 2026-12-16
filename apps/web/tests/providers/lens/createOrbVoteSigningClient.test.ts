import { createClient, custom, encodeFunctionData, parseAbi, walletActions } from 'viem';
import { lens } from 'viem/chains';
import { chainConfig as zksyncChainConfig, signTransaction } from 'viem/zksync';
import { afterEach, describe, expect, test, vi } from 'vitest';

const signOrbVoteTypedData = vi.hoisted(() => vi.fn());
const captureException = vi.hoisted(() => vi.fn());

vi.mock('#/providers/firefly/endpoint/signOrbVoteTypedData.js', () => ({ signOrbVoteTypedData }));
vi.mock('@dimensiondev/exception-tracker', () => ({ captureException, ExceptionId: {} }));

import { FetchError } from '#/constants/error.js';
import { createOrbVoteSigningClient } from '#/providers/lens/createOrbVoteSigningClient.js';

const ACCOUNT = '0x00000000000000000000000000000000000000a1';
const LENS_ACCOUNT = '0x00000000000000000000000000000000000000b2';
const PAYMASTER = '0x00000000000000000000000000000000000000c3';
const SIGNATURE = `0x${'11'.repeat(32)}${'22'.repeat(32)}1b` as const;

function createPrivyClient() {
    const request = vi.fn(async ({ method }: { method: string }) => {
        if (method === 'eth_chainId') return `0x${lens.id.toString(16)}`;
        if (method === 'eth_signTypedData_v4') return SIGNATURE;
        throw new Error(`unexpected ${method}`);
    });
    const client = createClient({
        chain: lens,
        account: ACCOUNT,
        transport: custom({ request }),
    }).extend(walletActions);
    return { client, request };
}

// What sendCustomEip712Transaction does: merge the zkSync config into the chain, then sign.
async function signVote(client: ReturnType<typeof createOrbVoteSigningClient>) {
    const chain = {
        ...lens,
        custom: zksyncChainConfig.custom,
        serializers: zksyncChainConfig.serializers,
        formatters: zksyncChainConfig.formatters,
    };
    return signTransaction(
        { ...client, chain } as typeof client,
        {
            account: ACCOUNT,
            chainId: lens.id,
            to: LENS_ACCOUNT,
            data: '0x1234',
            gas: 500000n,
            gasPerPubdata: 50000n,
            maxFeePerGas: 100n,
            maxPriorityFeePerGas: 0n,
            nonce: 7,
            paymaster: PAYMASTER,
            // general(bytes) with empty input, as the Lens API returns it.
            paymasterInput: encodeFunctionData({ abi: parseAbi(['function general(bytes input)']), args: ['0x'] }),
            value: 0n,
        } as unknown as Parameters<typeof signTransaction>[1],
    );
}

afterEach(() => {
    vi.clearAllMocks();
});

describe('createOrbVoteSigningClient', () => {
    test('signs the vote typed data through the PIN-free endpoint', async () => {
        const { client: privyClient, request } = createPrivyClient();
        signOrbVoteTypedData.mockResolvedValue(SIGNATURE);

        const serialized = await signVote(createOrbVoteSigningClient(privyClient));

        expect(serialized).toMatch(/^0x71/); // EIP-712 (type 113) transaction
        expect(signOrbVoteTypedData).toHaveBeenCalledTimes(1);
        expect(request).not.toHaveBeenCalledWith(expect.objectContaining({ method: 'eth_signTypedData_v4' }));

        // The typed-data shape the backend whitelist parses (Mask-X-Backend lens_account_v2.sign.ts);
        // the calldata itself is checked by the backend, not here.
        const typedData = JSON.parse(signOrbVoteTypedData.mock.calls[0][0]);
        expect(typedData.primaryType).toBe('Transaction');
        expect(typedData.domain).toEqual({ name: 'zkSync', version: '2', chainId: lens.id });
        expect(Object.keys(typedData.types).sort()).toEqual(['EIP712Domain', 'Transaction']);
        expect(Object.keys(typedData.message)).toEqual([
            'txType',
            'from',
            'to',
            'gasLimit',
            'gasPerPubdataByteLimit',
            'maxFeePerGas',
            'maxPriorityFeePerGas',
            'paymaster',
            'nonce',
            'value',
            'data',
            'factoryDeps',
            'paymasterInput',
        ]);
        expect(BigInt(typedData.message.from)).toBe(BigInt(ACCOUNT));
        expect(BigInt(typedData.message.to)).toBe(BigInt(LENS_ACCOUNT));
        expect(typedData.message.factoryDeps).toEqual([]);
    });

    test('falls back to the Privy wallet when the endpoint refuses, without reporting it', async () => {
        const { client: privyClient, request } = createPrivyClient();
        // The backend refuses with HTTP 400 and the code in the body.
        signOrbVoteTypedData.mockRejectedValue(
            new FetchError('400', 'u', 400, 'Bad Request', '{"code":2730,"error":["not allowed"]}'),
        );

        await expect(signVote(createOrbVoteSigningClient(privyClient))).resolves.toMatch(/^0x71/);
        expect(request.mock.calls.map(([args]) => args.method)).toContain('eth_signTypedData_v4');
        expect(captureException).not.toHaveBeenCalled();
    });

    test('reports an unexpected endpoint failure and still falls back', async () => {
        const { client: privyClient, request } = createPrivyClient();
        signOrbVoteTypedData.mockRejectedValue(new Error('network down'));

        await expect(signVote(createOrbVoteSigningClient(privyClient))).resolves.toMatch(/^0x71/);
        expect(request.mock.calls.map(([args]) => args.method)).toContain('eth_signTypedData_v4');
        expect(captureException).toHaveBeenCalledTimes(1);
    });
});

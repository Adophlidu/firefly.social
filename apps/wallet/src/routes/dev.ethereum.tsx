import { APP_BASE_PATH } from '@dimensiondev/envs/wallet';
import { IframeBridgeMethod, iframeBridgeProvider, registerBridgeFrame } from '@dimensiondev/iframe-bridge';
import { chains } from '@dimensiondev/web3/chains/eth';
import { isNativeTokenDebank } from '@dimensiondev/web3/utils/isNativeTokenDebank';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { type Address, encodeFunctionData, parseUnits, toHex } from 'viem';

import { Button } from '#/components/Button.js';
import { formatTokenFromFireflyTokenAsset } from '#/helpers/formatTokenFromFireflyTokenAsset.js';
import { usePrivyWallet } from '#/hooks/usePrivyWallet.js';
import { logger } from '#/lib/Logger.js';
import { getMultiChainTokensQuery } from '#/queries/firefly/multiChainTokens.js';

/**
 * Dev-only debug page: a native <select> instead of the shared Select, so this route
 * pulls in no dropdown machinery at all. Icons are dropped and their information folded
 * into the option text, which <option> can render.
 */
const DEV_SELECT_CLASS_NAME =
    'h-10 shrink-0 rounded-md border border-line bg-transparent px-3 py-2 text-sm shadow-sm outline-none';

export const Route = createFileRoute('/dev/ethereum')({
    component: EthereumDevPage,
});

export function EthereumDevPage() {
    const { evmAddress } = usePrivyWallet();

    const form = useForm<{
        chainId: number;
        tokenId: string;
        to: string;
        amount: string;
    }>({
        defaultValues: {
            chainId: chains[0]?.id ?? 1,
            tokenId: '',
            to: '',
            amount: '',
        },
        mode: 'onChange',
    });
    const { register, handleSubmit, setValue, watch, formState } = form;
    const chainId = watch('chainId');
    const tokenId = watch('tokenId');
    const to = watch('to');
    const amount = watch('amount');

    const query = useQuery({
        ...getMultiChainTokensQuery(
            evmAddress ? [evmAddress] : [],
            chains.map((c) => c.id),
        ),
        enabled: !!evmAddress,
    });

    const tokens = useMemo(() => {
        const assets = query.data?.tokenAssets ?? [];
        return assets.map((asset) => formatTokenFromFireflyTokenAsset(asset));
    }, [query.data]);

    const chainTokens = useMemo(() => {
        return tokens.filter((t) => t.chainId === chainId);
    }, [tokens, chainId]);

    const selectedToken = useMemo(() => {
        return chainTokens.find((t) => t.id === tokenId);
    }, [chainTokens, tokenId]);

    const canSubmit = !!evmAddress && !!selectedToken && !!to && !!amount;

    const onSubmit = async () => {
        if (!selectedToken) return;

        try {
            const from = evmAddress;
            const native = isNativeTokenDebank({
                id: selectedToken.id,
                chainId: selectedToken.chainId,
            });
            const amountWei = parseUnits(amount, selectedToken.decimals);

            const tx = native
                ? {
                      from,
                      to,
                      value: toHex(amountWei),
                  }
                : {
                      from,
                      to: selectedToken.id,
                      value: toHex(0),
                      data: encodeFunctionData({
                          abi: [
                              {
                                  type: 'function',
                                  name: 'transfer',
                                  stateMutability: 'nonpayable',
                                  inputs: [
                                      { name: 'to', type: 'address' },
                                      { name: 'value', type: 'uint256' },
                                  ],
                                  outputs: [{ type: 'bool' }],
                              },
                          ] as const,
                          functionName: 'transfer',
                          args: [to as Address, amountWei],
                      }),
                  };

            await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, {
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: toHex(selectedToken.chainId) }],
            });
            const currentChainId = await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, {
                method: 'eth_chainId',
                params: [],
            });
            logger.info(
                `[onSubmit] chainId: ${typeof currentChainId === 'string' ? currentChainId : JSON.stringify(currentChainId)}`,
            );
            const result = await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_EVM_RPC, {
                method: 'eth_sendTransaction',
                params: [tx],
            });
            logger.info(`[onSubmit] result: ${typeof result === 'string' ? result : JSON.stringify(result)}`);
        } catch (err) {
            alert(
                'Send failed (placeholder):\n' +
                    JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2),
            );
        }
    };

    return (
        <div className="mx-auto w-full max-w-[720px] px-4 py-6">
            <h1 className="mb-4 text-lg font-semibold">EVM Transfer (Dev)</h1>

            {!evmAddress ? (
                <div className="mb-4 rounded-md bg-bg p-3 text-sm">Please log in via Privy and connect a wallet</div>
            ) : null}

            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
                <div className="flex items-center gap-3">
                    <div className="w-20 shrink-0 text-sm">Chain</div>
                    <select
                        value={toHex(chainId)}
                        onChange={(event) => setValue('chainId', Number.parseInt(event.target.value, 16))}
                        className={DEV_SELECT_CLASS_NAME}
                        style={{ width: 220 }}
                    >
                        {chains.map((c) => (
                            <option key={c.id} value={toHex(c.id)}>
                                {c.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-3">
                    <div className="w-20 shrink-0 text-sm">Token</div>
                    <select
                        value={tokenId}
                        onChange={(event) => setValue('tokenId', event.target.value)}
                        className={DEV_SELECT_CLASS_NAME}
                        style={{ width: 300 }}
                    >
                        <option value="">
                            {query.isLoading
                                ? 'Loading...'
                                : chainTokens.length
                                  ? 'Select a token'
                                  : 'No tokens on this chain or wallet not connected'}
                        </option>
                        {chainTokens.map((t) => (
                            <option key={`${t.chainId}-${t.id}`} value={t.id}>
                                {`${t.symbol} — Balance: ${t.amount}`}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-3">
                    <div className="w-20 shrink-0 text-sm">Recipient</div>
                    <input
                        {...register('to', { required: true })}
                        autoComplete="off"
                        placeholder="0x... or ENS"
                        className="flex-1 rounded-md bg-bg px-3 py-2 text-sm outline-none"
                    />
                </div>

                <div className="flex items-center gap-3">
                    <div className="w-20 shrink-0 text-sm">Amount</div>
                    <input
                        {...register('amount', { required: true })}
                        autoComplete="off"
                        placeholder="Enter amount"
                        inputMode="decimal"
                        className="flex-1 rounded-md bg-bg px-3 py-2 text-sm outline-none"
                    />
                </div>

                <div className="flex justify-end">
                    <Button type="submit" disabled={!canSubmit}>
                        {formState.isSubmitting ? 'Submitting' : 'Submit'}
                    </Button>
                </div>
            </form>

            <iframe
                // The harness is the host here: the bridge only answers a registered frame.
                ref={(frame) => (frame ? registerBridgeFrame('wallet', frame) : undefined)}
                src={`${typeof window !== 'undefined' ? window.location.origin : ''}${APP_BASE_PATH}`}
                className="h-[600px] w-full max-w-[500px] rounded-lg border border-line shadow-sm"
            />
        </div>
    );
}

import { web3 } from '@coral-xyz/anchor';
import { APP_BASE_PATH } from '@dimensiondev/envs/wallet';
import {
    IframeBridgeMethod,
    iframeBridgeProvider,
    registerBridgeFrame,
    SolanaMethod,
    type SolanaResponse,
} from '@dimensiondev/iframe-bridge';
import { solana } from '@dimensiondev/web3/chains/sol';
import { useAppKitProvider } from '@reown/appkit/react';
import type { Provider } from '@reown/appkit-adapter-solana';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import bs58 from 'bs58';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';

import { Button } from '#/components/Button.js';
import { formatTokenFromFireflyTokenAsset } from '#/helpers/formatTokenFromFireflyTokenAsset.js';
import { logger } from '#/lib/Logger.js';
import { SolanaTransfer } from '#/providers/solana/Transfer.js';
import { getMultiChainTokensQuery } from '#/queries/firefly/multiChainTokens.js';

/**
 * Dev-only debug page: a native <select> instead of the shared Select, so this route
 * pulls in no dropdown machinery at all. Icons are dropped and their information folded
 * into the option text, which <option> can render.
 */
const DEV_SELECT_CLASS_NAME =
    'h-10 shrink-0 rounded-md border border-line bg-transparent px-3 py-2 text-sm shadow-sm outline-none';

export const Route = createFileRoute('/dev/solana')({
    component: SolanaDevPage,
});

function SolanaDevPage() {
    const { walletProvider } = useAppKitProvider<Provider>('solana');
    const solAddress = walletProvider?.publicKey?.toString() || '';

    const form = useForm<{ tokenId: string; to: string; amount: string }>({
        defaultValues: { tokenId: '', to: '', amount: '' },
        mode: 'onChange',
    });
    const { register, handleSubmit, setValue, watch, formState } = form;
    const tokenId = watch('tokenId');
    const to = watch('to');
    const amount = watch('amount');

    const query = useQuery({
        ...getMultiChainTokensQuery(solAddress ? [solAddress] : [], [solana.id]),
        enabled: !!solAddress,
    });

    const tokens = useMemo(() => {
        const assets = query.data?.tokenAssets ?? [];
        return assets.map((asset) => formatTokenFromFireflyTokenAsset(asset)).filter((t) => t.chainId === solana.id);
    }, [query.data]);

    const selectedToken = useMemo(() => tokens.find((t) => t.id === tokenId), [tokens, tokenId]);
    const canSubmit = !!solAddress && !!selectedToken && !!to && !!amount;

    const onSubmit = async () => {
        if (!selectedToken || !walletProvider) return;

        try {
            const transfer = new SolanaTransfer(walletProvider);
            const transaction = await transfer.getTransferTransaction({
                amount,
                to,
                token: selectedToken,
            });
            const latestBlockhash = await transfer.connection.getLatestBlockhash();
            transaction.recentBlockhash = latestBlockhash.blockhash;
            transaction.feePayer = new web3.PublicKey(solAddress);

            const raw = transaction.serialize({
                requireAllSignatures: false,
                verifySignatures: false,
            });
            const result = (await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_SOLANA_RPC, {
                method: SolanaMethod.SignAndSendTransaction,
                params: {
                    transaction: bs58.encode(raw),
                },
            })) as SolanaResponse<SolanaMethod.SignAndSendTransaction>;
            logger.info(result);
            alert(`Submitted. Signature: ${result}`);
        } catch (err) {
            alert(
                'Send failed (placeholder):\n' +
                    JSON.stringify({ error: err instanceof Error ? err.message : String(err) }, null, 2),
            );
        }
    };

    return (
        <div className="mx-auto w-full max-w-[720px] px-4 py-6">
            <h1 className="mb-4 text-lg font-semibold">Solana Transfer (Dev)</h1>

            {!solAddress ? (
                <div className="mb-4 rounded-md bg-bg p-3 text-sm">
                    Please log in via Privy and connect a Solana wallet
                </div>
            ) : null}

            <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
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
                                : tokens.length
                                  ? 'Select a token'
                                  : 'No tokens or wallet not connected'}
                        </option>
                        {tokens.map((t) => (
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
                        placeholder="Solana address (base58)"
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

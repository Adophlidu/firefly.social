import { privyVisibleChains } from '@dimensiondev/web3/chains/eth';
import { getChainInfo } from '@dimensiondev/web3/chains/getChainInfo';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { solana } from '@dimensiondev/web3/chains/sol';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useEffect } from 'react';

import { Button } from '#/components/Button.js';
import {
    DepositAccountRow,
    DepositAddressBlock,
    DepositMinRow,
    DepositWarningBanner,
    TokenContractRow,
} from '#/components/Deposit/DepositQrDetails.js';
import { type DepositQrChain, DepositQrPanel } from '#/components/Deposit/DepositQrPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import { MIN_PERPS_DEPOSIT_USD } from '#/constants/hyperliquid.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';
import { findDepositChainToken, resolveDepositTokenSymbol } from '#/helpers/deposit/depositSupportedTokens.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { DepositAllSupportedTokensChain, PolymarketDepositAddresses } from '#/providers/types/Firefly.js';
import { getPolymarketDepositAddressQueryOptions } from '#/queries/firefly/getPolymarketDepositAddressQueryOptions.js';
import { getPolymarketDepositAllSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketDepositAllSupportedTokensQueryOptions.js';
import { depositSelectionAtom } from '#/store/deposit/depositSelection.js';
import { store } from '#/store/index.js';

export const Route = createFileRoute('/deposit/qr')({
    validateSearch: depositSearchSchema,
    component: DepositQrPage,
});

const TRON_CHAIN_INFO = getChainInfo('tron', undefined);

/** Networks the embedded wallet can receive on (Privy EVM chains + Solana). */
const TOKENS_QR_CHAINS: DepositQrChain[] = [
    ...privyVisibleChains.map((chain) => ({ chainId: chain.id, chainName: chain.name })),
    { chainId: solana.id, chainName: 'Solana' },
];

/**
 * The deposit QR (Figma 2930:3010 / 2290:4433). Tokens shows the embedded
 * wallet's own address on the picked network; Predictions shows its bridge
 * deposit address with a token dropdown and minimum; Perps has no external
 * address yet (backend FW-8185 gap 4) and guides to a Token-account transfer.
 */
function DepositQrPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const account = search.account ?? 'tokens';
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    const { data: depositChains } = useQuery({
        ...getPolymarketDepositAllSupportedTokensQueryOptions(),
        enabled: account === 'predictions',
    });
    const { data: depositAddresses } = useQuery({
        ...getPolymarketDepositAddressQueryOptions(),
        enabled: account === 'predictions',
    });

    // Remember the completed selection so the next entry skips the pickers.
    useEffect(() => {
        if (search.chain === undefined) return;
        if (account !== 'tokens' && !search.token) return;
        store.set(depositSelectionAtom(account), {
            chainId: search.chain,
            tokenAddress: account === 'tokens' ? undefined : search.token,
        });
    }, [account, search.chain, search.token]);

    // The QR page's close exits the whole deposit flow (back only returns one step).
    const exitDeposit = () => navigate({ to: '/', replace: true });

    if (account === 'perps') {
        return (
            <>
                <NavigationBar onClose={exitDeposit}>
                    <Trans>Deposit</Trans>
                </NavigationBar>
                <div className="flex w-full flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
                    <p className="text-base font-semibold text-ui-v2-text-primary">
                        <Trans>Minimum ${MIN_PERPS_DEPOSIT_USD} USDC deposit</Trans>
                    </p>
                    <p className="text-sm leading-5 text-ui-v2-text-secondary">
                        <Trans>
                            External deposits to perps are not available yet. Transfer from your Token account instead —
                            it arrives as USDC on Arbitrum.
                        </Trans>
                    </p>
                    <Button
                        variant="primary"
                        size="lg"
                        className="h-12 w-full max-w-72 shrink-0 rounded-full"
                        onClick={() => navigate({ to: '/transfer', search: { from: 'tokens', to: 'perps' } })}
                    >
                        <Trans>Transfer from Tokens</Trans>
                    </Button>
                </div>
            </>
        );
    }

    if (account === 'tokens') {
        const chainId = search.chain ?? TOKENS_QR_CHAINS[0].chainId;
        const address = isSolanaChain(chainId) ? (solanaAddress ?? null) : (evmAddress ?? null);
        return (
            <>
                <NavigationBar onClose={exitDeposit}>
                    <Trans>Deposit via Crypto</Trans>
                </NavigationBar>
                <div className="no-scrollbar flex w-full flex-1 flex-col gap-4 overflow-y-auto p-4">
                    <DepositQrPanel
                        chains={TOKENS_QR_CHAINS}
                        selectedChainId={chainId}
                        onChangeChain={(next) =>
                            navigate({ to: '/deposit/qr', search: { account, chain: next }, replace: true })
                        }
                        address={address}
                    />
                    <div className="flex w-full flex-col px-2">
                        <DepositAddressBlock address={address} />
                        <DepositAccountRow account="tokens" />
                        <DepositWarningBanner />
                    </div>
                </div>
            </>
        );
    }

    return (
        <PredictionsQr
            account="predictions"
            search={search}
            depositChains={depositChains}
            depositAddresses={depositAddresses}
        />
    );
}

function PredictionsQr({
    account,
    search,
    depositChains,
    depositAddresses,
}: {
    account: 'predictions';
    search: { chain?: number; token?: string };
    depositChains?: DepositAllSupportedTokensChain[];
    depositAddresses?: PolymarketDepositAddresses;
}) {
    const navigate = useNavigate();

    const chains: DepositQrChain[] = (depositChains ?? []).map((chain) => ({
        chainId: chain.chain_id,
        chainName: chain.chain_name ?? '',
        icon: chain.chain_type === 'tron' ? TRON_CHAIN_INFO?.icon : undefined,
    }));
    const selectedChain = depositChains?.find((chain) => chain.chain_id === search.chain) ?? null;
    const address = selectedChain ? (depositAddresses?.[selectedChain.chain_type] ?? null) : null;
    // The `token` search param may carry another chain's variant of the token
    // (Select Token passes a representative address), so match it by symbol.
    const pickedSymbol = search.token
        ? (resolveDepositTokenSymbol(depositChains ?? [], search.token) ?? search.token)
        : undefined;
    const tokens = (selectedChain?.tokens ?? []).map((token) => ({
        address: token.token_address,
        symbol: token.token_symbol,
        icon: token.token_icon,
    }));
    const selectedToken =
        selectedChain && pickedSymbol ? (findDepositChainToken(selectedChain, pickedSymbol) ?? null) : null;

    return (
        <>
            <NavigationBar onClose={() => navigate({ to: '/', replace: true })}>
                <Trans>Deposit via Crypto</Trans>
            </NavigationBar>
            <div className="no-scrollbar flex w-full flex-1 flex-col gap-4 overflow-y-auto p-4">
                <DepositQrPanel
                    chains={chains}
                    selectedChainId={search.chain ?? null}
                    onChangeChain={(chainId) =>
                        navigate({
                            to: '/deposit/qr',
                            search: { account, chain: chainId, token: search.token },
                            replace: true,
                        })
                    }
                    tokens={tokens}
                    selectedTokenAddress={selectedToken?.token_address ?? null}
                    onChangeToken={(tokenAddress) =>
                        navigate({
                            to: '/deposit/qr',
                            search: { account, chain: search.chain, token: tokenAddress },
                            replace: true,
                        })
                    }
                    address={address}
                    tokenSymbol={selectedToken?.token_symbol}
                />
                <div className="flex w-full flex-col px-2">
                    <DepositAddressBlock address={address} />
                    <DepositAccountRow account="predictions" />
                    {selectedToken ? <TokenContractRow address={selectedToken.token_address} /> : null}
                    <DepositMinRow usd={selectedChain?.min_checkout_usd ?? 3} />
                    <DepositWarningBanner />
                </div>
            </div>
        </>
    );
}

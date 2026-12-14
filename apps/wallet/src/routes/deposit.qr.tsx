import { cn } from '@dimensiondev/utils/cn';
import { privyVisibleChains } from '@dimensiondev/web3/chains/eth';
import { getChainInfo } from '@dimensiondev/web3/chains/getChainInfo';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { solana } from '@dimensiondev/web3/chains/sol';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Navigate, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import {
    DepositAccountRow,
    DepositAddressBlock,
    DepositAddressError,
    DepositMinRow,
    DepositWarningBanner,
    TokenContractRow,
} from '#/components/Deposit/DepositQrDetails.js';
import { type DepositQrChain, DepositQrPanel } from '#/components/Deposit/DepositQrPanel.js';
import { LoadingPanel } from '#/components/LoadingPanel.js';
import { NavigationBar } from '#/components/NavigationBar.js';
import {
    filterWhitelistDepositChains,
    getWhitelistDepositPolicy,
    isWhitelistDepositAccount,
    type WhitelistDepositAccount,
} from '#/helpers/deposit/depositAccounts.js';
import { CARDS_FUNDING_TRANSFER_SEARCH } from '#/helpers/deposit/depositEntry.js';
import { depositSearchSchema } from '#/helpers/deposit/depositSearch.js';
import { findDepositChainToken, resolveDepositTokenSymbol } from '#/helpers/deposit/depositSupportedTokens.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { useRenaissAccount } from '#/hooks/cards/useRenaissAccount.js';
import { useEmbeddedWalletAddresses } from '#/hooks/useCachedWalletAddresses.js';
import type { DepositAllSupportedTokensChain } from '#/providers/types/Firefly.js';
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

/** The chain family an address resolution is asked about. */
type DepositChainType = DepositAllSupportedTokensChain['chain_type'];

/**
 * The deposit QR (Figma 2930:3010 / 2290:4433). Tokens shows the embedded
 * wallet's own address on the picked network; a whitelist account
 * (predictions/perps, FW-8386) shows the address its funds land on —
 * predictions its bridge deposit address, perps the Privy embedded wallet
 * (evmAddress, or solanaAddress on Solana).
 */
function DepositQrPage() {
    const search = Route.useSearch();
    const navigate = useNavigate();
    const account = search.account ?? 'tokens';
    const cardsAccount = useRenaissAccount();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { evmAddress, solanaAddress } = useEmbeddedWalletAddresses();

    const isWhitelist = isWhitelistDepositAccount(account);
    const { data: depositChains } = useQuery({
        ...getPolymarketDepositAllSupportedTokensQueryOptions(),
        enabled: isWhitelist,
    });
    // Only predictions has bridge deposit addresses; perps resolves its own.
    const {
        data: depositAddresses,
        isError: isDepositAddressError,
        refetch: refetchDepositAddress,
    } = useQuery({
        ...getPolymarketDepositAddressQueryOptions(),
        enabled: account === 'predictions',
    });

    // Remember the completed selection so the next entry skips the pickers.
    useEffect(() => {
        if (search.chain === undefined || account === 'cards') return;
        if (account !== 'tokens' && !search.token) return;
        store.set(depositSelectionAtom(account), {
            chainId: search.chain,
            tokenAddress: account === 'tokens' ? undefined : search.token,
        });
    }, [account, search.chain, search.token]);

    // The QR page's close exits the whole deposit flow (back only returns one step).
    const exitDeposit = () => navigate({ to: '/', replace: true });

    // Cards is funded through Transfer, Tokens → Cards (FW-8222); without a Cards account yet, the
    // Cards page offers Connect first.
    if (account === 'cards') {
        if (cardsAccount.isLoading) return <LoadingPanel />;
        if (!cardsAccount.isReady) return <Navigate to="/cards" replace />;
        return <Navigate to="/transfer" search={CARDS_FUNDING_TRANSFER_SEARCH} replace />;
    }

    if (account === 'tokens') {
        const chainId = search.chain ?? TOKENS_QR_CHAINS[0].chainId;
        const address = isSolanaChain(chainId) ? solanaAddress : evmAddress;
        return (
            <>
                <NavigationBar onClose={exitDeposit}>
                    <Trans>Deposit via Crypto</Trans>
                </NavigationBar>
                <div
                    className={cn(
                        'no-scrollbar flex w-full flex-1 flex-col gap-4 p-4',
                        isMenuOpen ? 'overflow-y-hidden' : 'overflow-y-auto',
                    )}
                >
                    <DepositQrPanel
                        chains={TOKENS_QR_CHAINS}
                        selectedChainId={chainId}
                        onChangeChain={(next) =>
                            navigate({ to: '/deposit/qr', search: { account, chain: next }, replace: true })
                        }
                        address={address}
                        onMenuOpenChange={setIsMenuOpen}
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

    // Where the picked chain's deposits land, per account (FW-8386): predictions
    // = its bridge deposit address; perps = the Privy embedded wallet.
    const resolveAddress: (chainType: DepositChainType) => string | null =
        account === 'perps'
            ? (chainType) => (chainType === 'svm' ? solanaAddress : evmAddress)
            : (chainType) => depositAddresses?.[chainType] ?? null;

    return (
        <WhitelistQr
            account={account}
            search={search}
            depositChains={depositChains}
            resolveAddress={resolveAddress}
            isAddressError={isDepositAddressError}
            onRetryAddress={() => refetchDepositAddress()}
        />
    );
}

function WhitelistQr({
    account,
    search,
    depositChains,
    resolveAddress,
    isAddressError,
    onRetryAddress,
}: {
    account: WhitelistDepositAccount;
    search: { chain?: number; token?: string };
    depositChains?: DepositAllSupportedTokensChain[];
    resolveAddress: (chainType: DepositChainType) => string | null;
    isAddressError: boolean;
    onRetryAddress: () => void;
}) {
    const navigate = useNavigate();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const policy = getWhitelistDepositPolicy(account);

    // The dropdown only offers chains this account's address covers — switching
    // to, say, Tron on perps would send the funds nowhere.
    const whitelistChains = filterWhitelistDepositChains(account, depositChains ?? []);
    const chains: DepositQrChain[] = whitelistChains.map((chain) => ({
        chainId: chain.chain_id,
        chainName: chain.chain_name ?? '',
        icon: chain.chain_type === 'tron' ? TRON_CHAIN_INFO?.icon : undefined,
    }));
    const selectedChain = whitelistChains.find((chain) => chain.chain_id === search.chain) ?? null;
    // A pick whose chain this account cannot receive on (a remembered pick from
    // another whitelist state, or an entry that vanished server-side) would
    // never resolve an address — restart the flow instead of spinning forever.
    const chainIsMissing = depositChains !== undefined && !selectedChain;
    useEffect(() => {
        if (chainIsMissing) navigate({ to: '/deposit/token', search: { account }, replace: true });
    }, [account, chainIsMissing, navigate]);
    if (chainIsMissing) return <LoadingPanel />;

    const address = selectedChain ? resolveAddress(selectedChain.chain_type) : null;
    // The `token` search param may carry another chain's variant of the token
    // (Select Token passes a representative address), so match it by symbol.
    const pickedSymbol = search.token
        ? (resolveDepositTokenSymbol(whitelistChains, search.token) ?? search.token)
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
            <div
                className={cn(
                    'no-scrollbar flex w-full flex-1 flex-col gap-4 p-4',
                    isMenuOpen ? 'overflow-y-hidden' : 'overflow-y-auto',
                )}
            >
                {isAddressError ? (
                    // Without an address the QR is pointless; offer a retry instead of the
                    // eternal spinners (FW-8270).
                    <DepositAddressError onRetry={onRetryAddress} />
                ) : (
                    <DepositQrPanel
                        chains={chains}
                        selectedChainId={search.chain ?? null}
                        onChangeChain={(chainId) => {
                            if (account === 'perps') {
                                captureWalletTelemetryEvent(
                                    WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_CHAIN,
                                    {
                                        chain_id: String(chainId),
                                    },
                                );
                            }
                            navigate({
                                to: '/deposit/qr',
                                search: { account, chain: chainId, token: search.token },
                                replace: true,
                            });
                        }}
                        tokens={tokens}
                        selectedTokenAddress={selectedToken?.token_address ?? null}
                        onChangeToken={(tokenAddress) => {
                            if (account === 'perps') {
                                captureWalletTelemetryEvent(
                                    WalletTelemetryEventId.PERPS_DEPOSIT_VIA_CRYPTO_CHANGE_TOKEN,
                                    {
                                        chain_id: String(selectedChain?.chain_id ?? ''),
                                        token_symbol:
                                            tokens.find((token) => token.address === tokenAddress)?.symbol ?? '',
                                    },
                                );
                            }
                            navigate({
                                to: '/deposit/qr',
                                search: { account, chain: search.chain, token: tokenAddress },
                                replace: true,
                            });
                        }}
                        address={address}
                        tokenSymbol={selectedToken?.token_symbol}
                        onMenuOpenChange={setIsMenuOpen}
                    />
                )}
                <div className="flex w-full flex-col px-2">
                    {isAddressError ? null : <DepositAddressBlock address={address} />}
                    <DepositAccountRow account={account} />
                    {selectedToken ? <TokenContractRow address={selectedToken.token_address} /> : null}
                    <DepositMinRow usd={policy.minUsd(selectedChain)} />
                    <DepositWarningBanner />
                </div>
            </div>
        </>
    );
}

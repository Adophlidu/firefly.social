import GlobeIcon from '@dimensiondev/assets/global.svg';
import QrCodeIcon from '@dimensiondev/assets/qrcode.svg';
import SearchIcon from '@dimensiondev/assets/search.svg';
import SelectedIcon from '@dimensiondev/assets/selected.svg';
import { SwapFromPage } from '@dimensiondev/enums';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { isSolanaChain } from '@dimensiondev/web3/chains';
import { formatTokenAddress } from '@dimensiondev/web3/utils';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useLocation, useNavigate, useSearch } from '@tanstack/react-router';
import { useAtomValue, useSetAtom } from 'jotai';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ChainIcon } from '#/components/ChainIcon.js';
import { NavigationBar, NavigationBarRight } from '#/components/NavigationBar.js';
import { NoResultsFallback } from '#/components/NoResultsFallback.js';
import {
    NetworkFilterBar,
    resolveStockSelectorBlockingError,
    StockTokenItem,
    type StockTokenItemData,
    StockTokenSections,
    TokenCategory,
    TokenCategoryTabs,
    type TokenCategoryValue,
} from '#/components/SwapUI/TokenSelector/index.js';
import { TokenIcon } from '#/components/TokenIcon.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { POLYMARKET_DEPOSIT_EVM_CHAIN_IDS } from '#/constants/ethereum.js';
import { formatTokenAmount } from '#/helpers/swap/formatSwapAmount.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import {
    createSwapTokenIdentityKey,
    filterChainsForLockedNetwork,
    isSameSwapChain,
    isSameSwapToken,
    resolveTokenSelectorLockedChainId,
} from '#/helpers/swap/swapPairPolicy.js';
import { useTrendingTokensForWithdraw } from '#/hooks/bet/useTrendingTokensForWithdraw.js';
import { useEffectiveSwapWalletAddress } from '#/hooks/swap/useEffectiveSwapWalletAddress.js';
import { useGoBackAfterSelectToken } from '#/hooks/swap/useGoBackAfterSelectToken.js';
import { useResolvedSwapTokens } from '#/hooks/swap/useResolvedSwapTokens.js';
import { normalizeRwaSearchKeyword, useRwaTokens } from '#/hooks/swap/useRwaTokens.js';
import { useSwapSupportedChains } from '#/hooks/swap/useSwapSupportedChains.js';
import { useSearchTokens, useSwapTokens } from '#/hooks/swap/useSwapTokens.js';
import { cn } from '#/lib/utils.js';
import type { SelectTokenSearch, SupportedChain, SwapToken } from '#/providers/swap/types.js';
import { getPolymarketWithdrawSupportedTokensQueryOptions } from '#/queries/firefly/getPolymarketWithdrawSupportedTokensQueryOptions.js';
import {
    fromAddressAtom,
    fromAmountAtom,
    fromChainIdAtom,
    selectedPayWalletAtom,
    selectedReceiveWalletAtom,
    setFromTokenAtom,
    setToTokenAtom,
    toChainIdAtom,
} from '#/store/swap/swapState.js';

export const Route = createFileRoute('/swap/select-token')({
    component: SelectTokenPage,
});

function sortStockTokensByVolume(tokens: readonly SwapToken[]): SwapToken[] {
    return [...tokens].sort((left, right) => {
        const leftVolume = Number.parseFloat(left.volume24h ?? '0');
        const rightVolume = Number.parseFloat(right.volume24h ?? '0');
        return (Number.isFinite(rightVolume) ? rightVolume : 0) - (Number.isFinite(leftVolume) ? leftVolume : 0);
    });
}

function toStockTokenItemData(token: SwapToken, supportedChains: readonly SupportedChain[]): StockTokenItemData {
    const supportedChain = supportedChains.find((chain) => isSameSwapChain(chain.chainId, token.chainId));
    const balance = Number.parseFloat(token.balance ?? '0');

    return {
        id: createSwapTokenIdentityKey(token),
        networkType: token.networkType ?? supportedChain?.networkType,
        networkName: supportedChain?.chainName,
        chainId: token.chainId,
        tokenLogoUrl: token.logoURI,
        chainLogoUrl: supportedChain?.logoUrl,
        issuer: token.issuer,
        issuerLogoUrl: token.issuerLogoURI,
        symbol: token.symbol,
        name: token.name,
        address: token.address,
        isOwned: Number.isFinite(balance) && balance > 0,
        balance: token.balance,
        usdValue: token.usdValue,
        marketCapUsd: token.marketCapUsd,
        priceChange24h: token.priceChange24h,
    };
}

function SelectTokenPage() {
    const { side, from } = useSearch({ from: '/swap/select-token' }) as Partial<SelectTokenSearch>;
    const navigate = useNavigate();
    const location = useLocation();
    const goBack = useGoBackAfterSelectToken(from);
    const setFromAmount = useSetAtom(fromAmountAtom);
    const setFromToken = useSetAtom(setFromTokenAtom);
    const setToToken = useSetAtom(setToTokenAtom);

    const fromChainId = useAtomValue(fromChainIdAtom);
    const toChainId = useAtomValue(toChainIdAtom);
    const fromAddress = useAtomValue(fromAddressAtom);
    const { fromToken, toToken } = useResolvedSwapTokens();
    const currentToken = side === 'receive' ? toToken : fromToken;
    const oppositeToken = side === 'receive' ? fromToken : toToken;
    const supportsTokenCategories = from === SwapFromPage.Swap;

    // Get selected wallet address setters
    const setSelectedPayWallet = useSetAtom(selectedPayWalletAtom);
    const setSelectedReceiveWallet = useSetAtom(selectedReceiveWalletAtom);

    // Get current side's chain ID to determine wallet address type
    const currentChainId = side === 'pay' ? fromChainId : side === 'receive' ? toChainId : null;

    const effectiveWalletAddress = useEffectiveSwapWalletAddress(side ?? 'pay', currentChainId);

    const [search, setSearch] = useState('');
    const [tokenCategory, setTokenCategory] = useState<TokenCategoryValue>(() =>
        supportsTokenCategories && currentToken?.isStockToken ? TokenCategory.TokenizedStock : TokenCategory.Crypto,
    );
    const [selectedChainId, setSelectedChainId] = useState<number | null>(null);
    const [selectedStockChainId, setSelectedStockChainId] = useState<number | null>(null);
    const [showFolded, setShowFolded] = useState(false);
    const [showChainMenu, setShowChainMenu] = useState(false);
    const chainMenuRef = useRef<HTMLDivElement>(null);
    const normalizedStockSearch = normalizeRwaSearchKeyword(search);
    const debouncedStockSearch = useDebouncedValue(normalizedStockSearch, 300);
    const isTokenizedStockCategory = supportsTokenCategories && tokenCategory === TokenCategory.TokenizedStock;

    const isBetDeposit = from === SwapFromPage.BetDeposit;
    const isPerpsDeposit = from === SwapFromPage.PerpsDeposit;
    const isWalletDeposit = isBetDeposit || isPerpsDeposit;
    const isBetPage = isWalletDeposit || from === SwapFromPage.BetWithdraw;

    const { data: trendingTokensForWithdraw } = useTrendingTokensForWithdraw({
        enabled: from === SwapFromPage.BetWithdraw,
        chainId: selectedChainId ?? undefined,
    });
    const { data: supportedChains, isLoading: isLoadingChains } = useSwapSupportedChains();
    const depositChainIds = useMemo(() => new Set([...POLYMARKET_DEPOSIT_EVM_CHAIN_IDS, 101]), []);
    const filteredSupportedChains = useMemo(
        () => (isBetPage ? supportedChains?.filter((c) => depositChainIds.has(c.chainId)) : supportedChains),
        [isBetPage, supportedChains, depositChainIds],
    );
    const stockSupportedChains = useMemo(
        () => supportedChains.filter((chain) => chain.isStockSwap === true),
        [supportedChains],
    );
    const lockedStockChainId = useMemo(
        () => resolveTokenSelectorLockedChainId(currentToken, oppositeToken, stockSupportedChains),
        [currentToken, oppositeToken, stockSupportedChains],
    );
    const activeCryptoChainId = lockedStockChainId ?? selectedChainId;
    const visibleCryptoSupportedChains = useMemo(
        () => filterChainsForLockedNetwork(filteredSupportedChains, lockedStockChainId),
        [filteredSupportedChains, lockedStockChainId],
    );
    const visibleStockSupportedChains = useMemo(
        () => filterChainsForLockedNetwork(stockSupportedChains, lockedStockChainId),
        [lockedStockChainId, stockSupportedChains],
    );
    const stockNetworkOptions = useMemo(
        () => visibleStockSupportedChains.map((chain) => ({ id: chain.chainId, name: chain.chainName })),
        [visibleStockSupportedChains],
    );
    const activeStockChainId = lockedStockChainId ?? selectedStockChainId;
    const stockBalanceWalletChainId = activeStockChainId ?? currentChainId;
    const stockWalletAddress = useEffectiveSwapWalletAddress(side ?? 'pay', stockBalanceWalletChainId);
    const currentTokenIdentity = currentToken ? createSwapTokenIdentityKey(currentToken) : null;

    useEffect(() => {
        if (!supportsTokenCategories || !currentTokenIdentity) return;
        setTokenCategory(currentToken?.isStockToken === true ? TokenCategory.TokenizedStock : TokenCategory.Crypto);
    }, [currentToken?.isStockToken, currentTokenIdentity, supportsTokenCategories]);

    useEffect(() => {
        if (lockedStockChainId !== null) setSelectedStockChainId(lockedStockChainId);
    }, [lockedStockChainId]);

    const {
        myTokens: rawMyTokens,
        recentTokens: rawRecentTokens,
        trendingTokens: rawTrendingTokensForSwap,
        isLoading,
    } = useSwapTokens({
        enabled: !isLoadingChains,
        chainId: activeCryptoChainId ?? undefined,
        selectedWalletAddress: effectiveWalletAddress,
        currentChainId,
        hideTrending: isBetPage,
        hideRecent: isWalletDeposit,
        supportedChains,
    });
    const { data: withdrawSupportedTokens } = useQuery({
        ...getPolymarketWithdrawSupportedTokensQueryOptions(),
        enabled: isBetPage,
    });

    const myTokens = useMemo(() => {
        const cryptoTokens = rawMyTokens.filter((token) => token.isStockToken !== true);
        if (!isBetPage || !withdrawSupportedTokens?.length) return cryptoTokens;

        const supportedSet = new Set(
            withdrawSupportedTokens.map((t) => `${t.chain_id}-${t.token_address.toLowerCase()}`),
        );
        return cryptoTokens.filter((token) => supportedSet.has(`${token.chainId}-${token.address.toLowerCase()}`));
    }, [isBetPage, withdrawSupportedTokens, rawMyTokens]);
    const recentTokens = useMemo(
        () => rawRecentTokens.filter((token) => token.isStockToken !== true),
        [rawRecentTokens],
    );
    const trendingTokens = useMemo(
        () =>
            (from === SwapFromPage.BetWithdraw ? trendingTokensForWithdraw : rawTrendingTokensForSwap)?.filter(
                (token) => token.isStockToken !== true,
            ) || [],
        [trendingTokensForWithdraw, rawTrendingTokensForSwap, from],
    );

    const { data: rawSearchResults = [], isLoading: isSearching } = useSearchTokens(
        isTokenizedStockCategory ? '' : search,
        activeCryptoChainId ? String(activeCryptoChainId) : undefined,
    );
    const searchResults = useMemo(
        () => rawSearchResults.filter((token) => token.isStockToken !== true),
        [rawSearchResults],
    );
    const stockBalanceChainIds = useMemo(
        () =>
            activeStockChainId === null
                ? stockSupportedChains
                      .filter((chain) => isSolanaChain(chain.chainId) === isSolanaChain(currentChainId))
                      .map((chain) => chain.chainId)
                : [activeStockChainId],
        [activeStockChainId, currentChainId, stockSupportedChains],
    );
    const {
        tokens: rawStockTokens,
        searchResults: rawStockSearchResults,
        sameStockTokens: rawSameStockTokens,
        ownedTokens: rawOwnedStockTokens,
        isLoading: isLoadingStockTokens,
        isSearching: isSearchingStockTokens,
        isLoadingSameStock,
        listError: stockListError,
        searchError: stockSearchError,
        sameStockError,
        balancesError: stockBalancesError,
        refetch: refetchStockTokens,
    } = useRwaTokens({
        enabled: isTokenizedStockCategory && !isLoadingChains && stockSupportedChains.length > 0,
        chainId: activeStockChainId ?? undefined,
        search: normalizedStockSearch ? debouncedStockSearch : '',
        selectedToken: currentToken?.isStockToken ? currentToken : null,
        walletAddress: stockWalletAddress,
        balanceChainIds: stockBalanceChainIds,
    });

    const handleSelect = useCallback(
        (token: SwapToken) => {
            if (lockedStockChainId !== null && !isSameSwapChain(token.chainId, lockedStockChainId)) return;

            if (from && from !== SwapFromPage.Swap) {
                goBack({
                    address: token.address,
                    chainId: token.chainId,
                });
                return;
            }

            if (side === 'pay') {
                const currentIsSolana = isSolanaChain(fromChainId);
                const newIsSolana = isSolanaChain(token.chainId);
                const isTokenChanged =
                    !fromAddress ||
                    !fromChainId ||
                    !isSameSwapToken(
                        { address: fromAddress, chainId: fromChainId },
                        { address: token.address, chainId: token.chainId },
                    );
                setFromToken({ address: token.address, chainId: token.chainId, token });
                if (isTokenChanged) {
                    setFromAmount('');
                }
                if (currentIsSolana !== newIsSolana) {
                    setSelectedPayWallet(null);
                }
                if (
                    (token.isStockToken || oppositeToken?.isStockToken) &&
                    !isSameSwapChain(token.chainId, toChainId) &&
                    isSolanaChain(toChainId) !== newIsSolana
                ) {
                    setSelectedReceiveWallet(null);
                }
            } else {
                const currentIsSolana = isSolanaChain(toChainId);
                const newIsSolana = isSolanaChain(token.chainId);
                setToToken({ address: token.address, chainId: token.chainId, token });
                if (currentIsSolana !== newIsSolana) {
                    setSelectedReceiveWallet(null);
                }
                if (
                    (token.isStockToken || oppositeToken?.isStockToken) &&
                    !isSameSwapChain(token.chainId, fromChainId) &&
                    isSolanaChain(fromChainId) !== newIsSolana
                ) {
                    setSelectedPayWallet(null);
                }
            }
            goBack();
        },
        [
            side,
            goBack,
            setFromToken,
            setToToken,
            setSelectedPayWallet,
            setSelectedReceiveWallet,
            setFromAmount,
            fromChainId,
            toChainId,
            fromAddress,
            from,
            lockedStockChainId,
            oppositeToken?.isStockToken,
        ],
    );

    // Filter by search and selected chain
    const filterTokens = useCallback(
        (tokens: SwapToken[]) => {
            let filtered = tokens.filter((token) => token.isStockToken !== true);
            if (activeCryptoChainId !== null) {
                filtered = filtered.filter((token) => isSameSwapChain(token.chainId, activeCryptoChainId));
            }
            if (search) {
                const searchLower = search.toLowerCase();
                filtered = filtered.filter(
                    (token) =>
                        token.symbol.toLowerCase().includes(searchLower) ||
                        token.name.toLowerCase().includes(searchLower) ||
                        token.address.toLowerCase().includes(searchLower),
                );
            }
            return filtered;
        },
        [activeCryptoChainId, search],
    );

    const filteredMyTokens = useMemo(() => filterTokens(myTokens), [filterTokens, myTokens]);
    const filteredRecentTokens = useMemo(() => filterTokens(recentTokens), [filterTokens, recentTokens]);
    const filteredTrendingTokens = useMemo(() => filterTokens(trendingTokens), [filterTokens, trendingTokens]);
    const filteredSearchResults = useMemo(() => filterTokens(searchResults), [filterTokens, searchResults]);

    // Fold tokens with value < $1 or no value
    const [visibleMyTokens, foldedMyTokens] = useMemo(() => {
        const visible: SwapToken[] = [];
        const folded: SwapToken[] = [];
        for (const token of filteredMyTokens) {
            if (token.usdValue === undefined || token.usdValue < 1) {
                folded.push(token);
            } else {
                visible.push(token);
            }
        }

        return [visible, folded];
    }, [filteredMyTokens]);

    const filterStockTokensForNetwork = useCallback(
        (tokens: readonly SwapToken[]) =>
            tokens.filter(
                (token) =>
                    stockSupportedChains.some((chain) => isSameSwapChain(chain.chainId, token.chainId)) &&
                    (activeStockChainId === null || isSameSwapChain(activeStockChainId, token.chainId)),
            ),
        [activeStockChainId, stockSupportedChains],
    );
    const stockTokens = useMemo(
        () => sortStockTokensByVolume(filterStockTokensForNetwork(rawStockTokens)),
        [filterStockTokensForNetwork, rawStockTokens],
    );
    const sameStockTokens = useMemo(
        () => sortStockTokensByVolume(filterStockTokensForNetwork(rawSameStockTokens)),
        [filterStockTokensForNetwork, rawSameStockTokens],
    );
    const ownedStockTokens = useMemo(
        () => filterStockTokensForNetwork(rawOwnedStockTokens),
        [filterStockTokensForNetwork, rawOwnedStockTokens],
    );
    const stockSearchResults = useMemo(
        () => filterStockTokensForNetwork(rawStockSearchResults),
        [filterStockTokensForNetwork, rawStockSearchResults],
    );
    const stockTokensById = useMemo(
        () =>
            new Map(
                [...stockTokens, ...sameStockTokens, ...stockSearchResults, ...ownedStockTokens].map((token) => [
                    createSwapTokenIdentityKey(token),
                    token,
                ]),
            ),
        [ownedStockTokens, sameStockTokens, stockSearchResults, stockTokens],
    );
    const sameStockItems = useMemo(
        () => sameStockTokens.map((token) => toStockTokenItemData(token, stockSupportedChains)),
        [sameStockTokens, stockSupportedChains],
    );
    const ownedStockItems = useMemo(
        () => ownedStockTokens.map((token) => toStockTokenItemData(token, stockSupportedChains)),
        [ownedStockTokens, stockSupportedChains],
    );
    const trendingStockItems = useMemo(
        () => stockTokens.map((token) => toStockTokenItemData(token, stockSupportedChains)),
        [stockSupportedChains, stockTokens],
    );
    const stockSearchItems = useMemo(
        () => stockSearchResults.map((token) => toStockTokenItemData(token, stockSupportedChains)),
        [stockSearchResults, stockSupportedChains],
    );
    const selectedStockTokenId = currentToken?.isStockToken ? createSwapTokenIdentityKey(currentToken) : undefined;
    const sameStockSymbol =
        currentToken?.stockCode ?? sameStockTokens.find((token) => token.stockCode)?.stockCode ?? currentToken?.symbol;

    const handleStockItemSelect = useCallback(
        (item: StockTokenItemData) => {
            const token = stockTokensById.get(item.id);
            if (token) handleSelect(token);
        },
        [handleSelect, stockTokensById],
    );

    const handleTokenCategoryChange = useCallback((nextCategory: TokenCategoryValue) => {
        setTokenCategory(nextCategory);
        setSearch('');
        setShowChainMenu(false);
    }, []);

    const handleStockNetworkChange = useCallback(
        (chainId: string | number | null) => {
            if (lockedStockChainId !== null) return;
            setSelectedStockChainId(typeof chainId === 'number' ? chainId : null);
        },
        [lockedStockChainId],
    );

    const handleCryptoNetworkChange = useCallback(
        (chainId: number | null) => {
            if (lockedStockChainId !== null) return;
            setSelectedChainId(chainId);
        },
        [lockedStockChainId],
    );

    const scrollRef = useRef<HTMLDivElement>(null);

    // Close chain menu on click outside
    useEffect(() => {
        if (!showChainMenu) return;

        function handleClickOutside(e: MouseEvent) {
            if (chainMenuRef.current && !chainMenuRef.current.contains(e.target as Node)) {
                setShowChainMenu(false);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [showChainMenu]);
    // Scroll to selected chain button when selectedChainId changes
    useEffect(() => {
        if (!scrollRef.current) return;

        const button = scrollRef.current.querySelector(
            `button[data-chain-id="${activeCryptoChainId || 'all'}"]`,
        ) as HTMLButtonElement | null;
        if (!button) return;

        button.scrollIntoView({ behavior: 'smooth', inline: 'center' });
    }, [activeCryptoChainId, isTokenizedStockCategory]);

    const cryptoSearchMode = search.length >= 2;
    const stockSearchMode = normalizedStockSearch.length > 0;
    const isSearchMode = isTokenizedStockCategory ? stockSearchMode : cryptoSearchMode;
    const isDebouncingStockSearch = stockSearchMode && normalizedStockSearch !== debouncedStockSearch;
    const pageIsLoading = isTokenizedStockCategory
        ? stockSearchMode
            ? isDebouncingStockSearch || isSearchingStockTokens
            : isLoadingChains || isLoadingStockTokens || isLoadingSameStock
        : cryptoSearchMode
          ? isSearching
          : isLoading || isLoadingChains;
    const hasNoResults = isTokenizedStockCategory
        ? stockSearchMode
            ? !pageIsLoading && stockSearchItems.length === 0
            : !pageIsLoading &&
              sameStockItems.length === 0 &&
              ownedStockItems.length === 0 &&
              trendingStockItems.length === 0
        : cryptoSearchMode
          ? !isSearching && filteredSearchResults.length === 0
          : !isLoading &&
            visibleMyTokens.length === 0 &&
            foldedMyTokens.length === 0 &&
            filteredRecentTokens.length === 0 &&
            filteredTrendingTokens.length === 0;
    const criticalStockError = stockSearchMode ? stockSearchError : stockListError;
    const partialStockError = stockSearchMode ? stockBalancesError : (sameStockError ?? stockBalancesError);
    const blockingStockError = resolveStockSelectorBlockingError(criticalStockError, partialStockError, hasNoResults);

    return (
        <main className="flex h-screen w-full flex-col overflow-hidden bg-bg02">
            <div className="shrink-0 bg-bg02">
                <NavigationBar onBack={() => goBack()}>
                    {isBetDeposit ? <Trans>Fund via Firefly Wallet</Trans> : <Trans>Select Token</Trans>}
                    {isBetDeposit ? (
                        <NavigationBarRight>
                            <button
                                type="button"
                                aria-label={t`Deposit via QR code`}
                                className="flex items-center justify-center rounded-md p-1 text-main hover:bg-lightBg"
                                onClick={() => {
                                    captureWalletTelemetryEvent(
                                        WalletTelemetryEventId.BETS_DEPOSIT_VIA_CRYPTO_CLICK,
                                        {},
                                    );
                                    navigate({
                                        to: location.pathname,
                                        search: { ...location.search, modal: ModalType.DepositViaCrypto },
                                        replace: true,
                                    });
                                }}
                            >
                                <QrCodeIcon width={24} height={24} aria-hidden />
                            </button>
                        </NavigationBarRight>
                    ) : null}
                </NavigationBar>

                <div className="flex flex-col gap-2 px-4 pb-2">
                    <div
                        className={cn(
                            'flex items-center gap-1 bg-primaryBottom px-3',
                            supportsTokenCategories ? 'h-11 rounded-[22px]' : 'h-10 rounded-lg',
                        )}
                    >
                        <SearchIcon width={18} height={18} className="shrink-0 text-secondary" />
                        <input
                            type="text"
                            placeholder={t`Search symbol or contract`}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-full flex-1 border-none bg-transparent text-[15px] text-main outline-none placeholder:text-secondary focus:ring-0"
                        />
                    </div>

                    {supportsTokenCategories ? (
                        <TokenCategoryTabs
                            value={tokenCategory}
                            onValueChange={handleTokenCategoryChange}
                            className="-mx-4 w-[calc(100%+2rem)]"
                        />
                    ) : null}

                    {isTokenizedStockCategory ? (
                        <div ref={chainMenuRef} className="relative -mx-4 w-[calc(100%+2rem)]">
                            <NetworkFilterBar
                                networks={stockNetworkOptions}
                                value={activeStockChainId}
                                onValueChange={handleStockNetworkChange}
                                onOpenNetworkMenu={() => setShowChainMenu((open) => !open)}
                                networkMenuOpen={showChainMenu}
                                hideAll={lockedStockChainId !== null}
                                className="bg-bg02 px-4"
                            />
                            {showChainMenu ? (
                                <div className="no-scrollbar absolute right-4 top-full z-20 mt-1 max-h-[70vh] min-w-[200px] overflow-y-auto rounded-xl bg-primaryBottom shadow-[0_8px_64px_0_rgba(0,0,0,0.1)]">
                                    {lockedStockChainId === null ? (
                                        <>
                                            <button
                                                type="button"
                                                className="flex w-full items-center gap-2 px-4 py-[11px]"
                                                onClick={() => {
                                                    setSelectedStockChainId(null);
                                                    setShowChainMenu(false);
                                                }}
                                            >
                                                <GlobeIcon className="size-6 text-main" />
                                                <span className="text-sm font-semibold text-main">
                                                    <Trans>All networks</Trans>
                                                </span>
                                                {activeStockChainId === null ? (
                                                    <SelectedIcon className="ml-auto size-6 text-main" />
                                                ) : null}
                                            </button>
                                            <div className="h-px bg-line" />
                                        </>
                                    ) : null}
                                    {visibleStockSupportedChains.map((chain) => (
                                        <button
                                            key={chain.chainId}
                                            type="button"
                                            className="flex w-full items-center gap-2 px-4 py-[11px]"
                                            onClick={() => {
                                                if (lockedStockChainId === null) {
                                                    setSelectedStockChainId(chain.chainId);
                                                }
                                                setShowChainMenu(false);
                                            }}
                                        >
                                            <div className="flex size-6 items-center justify-center overflow-hidden rounded-lg border border-line">
                                                <ChainIcon
                                                    chainId={chain.chainId}
                                                    icon={chain.logoUrl}
                                                    className="rounded-none"
                                                />
                                            </div>
                                            <span className="truncate text-sm font-semibold text-main">
                                                {chain.chainName}
                                            </span>
                                            {activeStockChainId !== null &&
                                            isSameSwapChain(activeStockChainId, chain.chainId) ? (
                                                <SelectedIcon className="ml-auto size-6 text-main" />
                                            ) : null}
                                        </button>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 py-1">
                            <div className="relative flex-1 overflow-hidden">
                                <div ref={scrollRef} className="no-scrollbar flex gap-2 overflow-x-auto">
                                    {lockedStockChainId === null ? (
                                        <button
                                            type="button"
                                            data-chain-id="all"
                                            onClick={() => handleCryptoNetworkChange(null)}
                                            className={cn(
                                                'shrink-0 rounded-[10px] px-2 py-1.5 font-inter text-[14px] font-semibold leading-[21px]',
                                                activeCryptoChainId === null
                                                    ? 'bg-highlight text-white'
                                                    : 'bg-primaryBottom text-main',
                                            )}
                                        >
                                            <Trans>All</Trans>
                                        </button>
                                    ) : null}
                                    {visibleCryptoSupportedChains.map((chain) => (
                                        <button
                                            key={chain.chainId}
                                            type="button"
                                            data-chain-id={chain.chainId}
                                            onClick={() =>
                                                handleCryptoNetworkChange(
                                                    activeCryptoChainId === chain.chainId ? null : chain.chainId,
                                                )
                                            }
                                            className={cn(
                                                'shrink-0 rounded-[10px] px-2 py-1.5 font-inter text-[14px] font-semibold leading-[21px]',
                                                activeCryptoChainId === chain.chainId
                                                    ? 'bg-highlight text-white'
                                                    : 'bg-primaryBottom text-main',
                                            )}
                                        >
                                            {chain.chainName}
                                        </button>
                                    ))}
                                </div>
                                <div className="pointer-events-none absolute right-0 top-1/2 h-[33px] w-6 -translate-y-1/2 bg-gradient-to-l from-bg02 to-transparent" />
                            </div>
                            <div ref={chainMenuRef} className="relative shrink-0">
                                <button
                                    type="button"
                                    aria-label={t`Choose a network`}
                                    aria-expanded={showChainMenu}
                                    className="flex items-center justify-center py-1.5"
                                    onClick={() => setShowChainMenu(!showChainMenu)}
                                >
                                    <GlobeIcon className="size-5 text-main" aria-hidden />
                                </button>
                                {showChainMenu ? (
                                    <div className="no-scrollbar absolute right-0 top-full z-20 mt-1 max-h-[70vh] min-w-[200px] overflow-y-auto rounded-xl bg-primaryBottom shadow-[0_8px_64px_0_rgba(0,0,0,0.1)]">
                                        {lockedStockChainId === null ? (
                                            <>
                                                <button
                                                    type="button"
                                                    className="flex w-full items-center gap-2 px-4 py-[11px]"
                                                    onClick={() => {
                                                        handleCryptoNetworkChange(null);
                                                        setShowChainMenu(false);
                                                    }}
                                                >
                                                    <GlobeIcon className="size-6 text-main" />
                                                    <span className="text-sm font-semibold text-main">
                                                        <Trans>All networks</Trans>
                                                    </span>
                                                    {activeCryptoChainId === null ? (
                                                        <SelectedIcon className="ml-auto size-6 text-main" />
                                                    ) : null}
                                                </button>
                                                <div className="h-px bg-line" />
                                            </>
                                        ) : null}
                                        {visibleCryptoSupportedChains.map((chain) => (
                                            <button
                                                key={chain.chainId}
                                                type="button"
                                                className="flex w-full items-center gap-2 px-4 py-[11px]"
                                                onClick={() => {
                                                    handleCryptoNetworkChange(chain.chainId);
                                                    setShowChainMenu(false);
                                                }}
                                            >
                                                <div className="flex size-6 items-center justify-center overflow-hidden rounded-lg border border-line">
                                                    <ChainIcon
                                                        chainId={chain.chainId}
                                                        icon={chain.logoUrl}
                                                        className="rounded-none"
                                                    />
                                                </div>
                                                <span className="truncate text-sm font-semibold text-main">
                                                    {chain.chainName}
                                                </span>
                                                {activeCryptoChainId === chain.chainId ? (
                                                    <SelectedIcon className="ml-auto size-6 text-main" />
                                                ) : null}
                                            </button>
                                        ))}
                                    </div>
                                ) : null}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                {pageIsLoading ? (
                    <LoadingSkeleton
                        hideTrending={isWalletDeposit}
                        hideRecent={isWalletDeposit || isTokenizedStockCategory}
                    />
                ) : isTokenizedStockCategory && blockingStockError ? (
                    <StockTokenLoadError onRetry={() => void refetchStockTokens()} />
                ) : hasNoResults ? (
                    <NoResultsFallback
                        className="mt-8"
                        message={
                            isSearchMode
                                ? t`Oops! We couldn't find any tokens matching your search.`
                                : t`No tokens available`
                        }
                    />
                ) : isTokenizedStockCategory ? (
                    <div className="flex flex-col">
                        {partialStockError ? (
                            <StockTokenPartialError onRetry={() => void refetchStockTokens()} />
                        ) : null}
                        {stockSearchMode ? (
                            stockSearchItems.map((item) => (
                                <StockTokenItem
                                    key={item.id}
                                    token={item}
                                    selected={selectedStockTokenId === item.id}
                                    onSelect={handleStockItemSelect}
                                />
                            ))
                        ) : (
                            <StockTokenSections
                                sameStockSymbol={sameStockSymbol}
                                sameStockTokens={sameStockItems}
                                yourTokens={ownedStockItems}
                                trendingTokens={trendingStockItems}
                                selectedTokenId={selectedStockTokenId}
                                onSelect={handleStockItemSelect}
                            />
                        )}
                    </div>
                ) : cryptoSearchMode ? (
                    <div className="flex flex-col">
                        {filteredSearchResults.map((token) => (
                            <TrendingTokenItem
                                key={`search-${token.chainId}-${token.address}`}
                                token={token}
                                onClick={() => handleSelect(token)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {visibleMyTokens.length > 0 || foldedMyTokens.length > 0 ? (
                            <div className="flex flex-col">
                                {isWalletDeposit ? null : (
                                    <div className="px-3 text-[13px] font-medium leading-[17px] text-main/60">
                                        <Trans>Your tokens</Trans>
                                    </div>
                                )}
                                {visibleMyTokens.map((token) => (
                                    <MyTokenItem
                                        key={`my-${token.chainId}-${token.address}`}
                                        token={token}
                                        onClick={() => handleSelect(token)}
                                    />
                                ))}
                                {foldedMyTokens.length > 0 ? (
                                    <button
                                        type="button"
                                        onClick={() => setShowFolded(!showFolded)}
                                        className="ml-4 flex items-center gap-1 self-start rounded-[10px] bg-lightBg px-2 py-1.5"
                                    >
                                        <span className="text-[13px] font-medium leading-[17px] text-main/60">
                                            {showFolded ? t`Hide assets < 1 USD` : t`Show assets < 1 USD`}
                                        </span>
                                        {showFolded ? (
                                            <ChevronUp size={14} className="text-secondary" />
                                        ) : (
                                            <ChevronDown size={14} className="text-secondary" />
                                        )}
                                    </button>
                                ) : null}
                                {showFolded
                                    ? foldedMyTokens.map((token) => (
                                          <MyTokenItem
                                              key={`my-${token.chainId}-${token.address}`}
                                              token={token}
                                              onClick={() => handleSelect(token)}
                                          />
                                      ))
                                    : null}
                            </div>
                        ) : null}

                        {filteredRecentTokens.length > 0 ? (
                            <div className="flex flex-col">
                                <div className="px-3 text-[13px] font-medium leading-[17px] text-main/60">
                                    <Trans>Recent</Trans>
                                </div>
                                {filteredRecentTokens.map((token) => (
                                    <MyTokenItem
                                        key={`recent-${token.chainId}-${token.address}`}
                                        token={token}
                                        onClick={() => handleSelect(token)}
                                    />
                                ))}
                            </div>
                        ) : null}

                        {filteredTrendingTokens.length > 0 ? (
                            <div className="flex flex-col">
                                <div className="px-3 text-[13px] font-medium leading-[17px] text-main/60">
                                    <Trans>Trendings</Trans>
                                </div>
                                {filteredTrendingTokens.map((token) => (
                                    <TrendingTokenItem
                                        key={`trending-${token.chainId}-${token.address}`}
                                        token={token}
                                        onClick={() => handleSelect(token)}
                                    />
                                ))}
                            </div>
                        ) : null}
                    </div>
                )}
            </div>
        </main>
    );
}

interface StockTokenErrorProps {
    onRetry: () => void;
}

function StockTokenLoadError({ onRetry }: StockTokenErrorProps) {
    return (
        <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold text-main">
                    <Trans>Unable to load tokenized stocks</Trans>
                </span>
                <span className="text-xs font-medium text-second">
                    <Trans>Check your connection and try again.</Trans>
                </span>
            </div>
            <button
                type="button"
                onClick={onRetry}
                className="h-8 rounded-full bg-main px-4 text-sm font-semibold text-primaryBottom outline-none focus-visible:ring-2 focus-visible:ring-main focus-visible:ring-offset-2"
            >
                <Trans>Try again</Trans>
            </button>
        </div>
    );
}

function StockTokenPartialError({ onRetry }: StockTokenErrorProps) {
    return (
        <div
            role="status"
            className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-xl bg-lightBg px-3 py-2"
        >
            <span className="text-xs font-medium text-second">
                <Trans>Some token data could not be loaded.</Trans>
            </span>
            <button
                type="button"
                onClick={onRetry}
                className="shrink-0 text-xs font-semibold text-main outline-none focus-visible:underline"
            >
                <Trans>Try again</Trans>
            </button>
        </div>
    );
}

function SkeletonRow() {
    return (
        <div className="flex items-center gap-3 px-3 py-4">
            <div className="size-9 shrink-0 rounded-[20px] bg-lightBg dark:bg-white/10" />
            <div className="flex flex-1 items-start justify-between">
                <div className="flex flex-col gap-1">
                    <div className="h-3 w-24 rounded-lg bg-lightBg dark:bg-white/10" />
                    <div className="h-3 w-12 rounded-lg bg-lightBg dark:bg-white/10" />
                </div>
                <div className="h-3 w-24 rounded-lg bg-lightBg dark:bg-white/10" />
            </div>
        </div>
    );
}

interface LoadingSkeletonProps {
    hideTrending?: boolean;
    hideRecent?: boolean;
}

function LoadingSkeleton({ hideTrending, hideRecent }: LoadingSkeletonProps) {
    if (hideTrending && hideRecent) {
        return (
            <div className="w-full">
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
                <SkeletonRow />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col">
                <div className="px-3 text-[13px] font-medium leading-[17px] text-main/60">
                    <Trans>Your tokens</Trans>
                </div>
                <SkeletonRow />
                <SkeletonRow />
            </div>
            {!hideTrending ? (
                <div className="flex flex-col">
                    <div className="px-3 text-[13px] font-medium leading-[17px] text-main/60">
                        <Trans>Trendings</Trans>
                    </div>
                    <SkeletonRow />
                    <SkeletonRow />
                    <SkeletonRow />
                </div>
            ) : null}
        </div>
    );
}

interface TokenItemProps {
    token: SwapToken;
    onClick: () => void;
}

interface TokenItemBaseProps {
    token: SwapToken;
    onClick?: () => void;
    subtitle: React.ReactNode;
    children?: React.ReactNode;
}

const TokenItemBase = memo(function TokenItemBase({ token, onClick, subtitle, children }: TokenItemBaseProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center gap-3 px-3 py-4 transition-colors hover:bg-lightBg"
        >
            <TokenIcon
                icon={token.logoURI}
                symbol={token.symbol}
                name={token.name}
                chainId={token.chainId}
                networkType={token.networkType}
                size={36}
                badgeSize={16}
                className="shrink-0 rounded-[18px]"
                badgeClassName="rounded-md border-[1.5px] border-white"
            />
            <div className="flex flex-1 flex-col items-start gap-1">
                <span className="truncate text-sm font-semibold text-main">{token.name}</span>
                <span className="truncate text-[12px] font-medium leading-[14px] text-main/60">{subtitle}</span>
            </div>
            {children}
        </button>
    );
});

const MyTokenItem = memo(function MyTokenItem({ token, onClick }: TokenItemProps) {
    const formattedBalance = token.balance ? formatTokenAmount(token.balance) : null;
    const formattedUsdValue = token.usdValue ? formatTokenUSD(token.usdValue, { minDisplay: 0.01 }) : null;
    const truncatedAddress = formatTokenAddress(token.address);

    const subtitle = formattedBalance
        ? `${formattedBalance} ${token.symbol}\u{FF5C}${truncatedAddress}`
        : truncatedAddress;

    return (
        <TokenItemBase token={token} onClick={onClick} subtitle={subtitle}>
            {formattedUsdValue ? (
                <span className="shrink-0 text-right text-[14px] font-semibold leading-[14px] text-main">
                    {formattedUsdValue}
                </span>
            ) : null}
        </TokenItemBase>
    );
});

const TrendingTokenItem = memo(function TrendingTokenItem({ token, onClick }: TokenItemProps) {
    const truncatedAddress = formatTokenAddress(token.address);
    const marketCap = token.marketCapUsd ? formatMarketCap(parseFloat(token.marketCapUsd)) : null;
    const priceChange = token.priceChange24h
        ? `${parseFloat(token.priceChange24h) >= 0 ? '+' : ''}${parseFloat(token.priceChange24h).toFixed(2)}%`
        : null;
    const isPriceDown = token.priceChange24h ? Number.parseFloat(token.priceChange24h) < 0 : false;

    const subtitle = `${token.symbol}\u{FF5C}${truncatedAddress}`;

    return (
        <TokenItemBase token={token} onClick={onClick} subtitle={subtitle}>
            {marketCap || priceChange ? (
                <div className="flex shrink-0 flex-col items-end gap-1">
                    {marketCap ? (
                        <span className="text-right text-[14px] font-semibold leading-[14px] text-main">
                            {marketCap}
                        </span>
                    ) : null}
                    {priceChange ? (
                        <span
                            className={cn(
                                'text-right text-[12px] font-medium leading-[12px]',
                                isPriceDown
                                    ? 'text-[#D61F32] dark:text-[#FF6976]'
                                    : 'text-[#23751D] dark:text-[#6FD367]',
                            )}
                        >
                            {priceChange}
                        </span>
                    ) : null}
                </div>
            ) : null}
        </TokenItemBase>
    );
});

function formatMarketCap(value: number): string {
    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
    return formatTokenUSD(value, { minDisplay: 0.01 });
}

import NoDataIllustration from '@dimensiondev/assets/wallet-empty.svg';
import { SwapFromPage } from '@dimensiondev/enums';
import { useDebouncedValue } from '@dimensiondev/hooks/useDebouncedValue';
import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { QrcodeIcon } from '@dimensiondev/icons/QrcodeIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { cn } from '@dimensiondev/utils/cn';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { isSolanaChain } from '@dimensiondev/web3/chains/isSolanaChain';
import { formatTokenAddress } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, useLocation, useNavigate, useSearch } from '@tanstack/react-router';
import { useAtomValue, useSetAtom } from 'jotai';
import { type CSSProperties, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { ChainIcon } from '#/components/ChainIcon.js';
import { NavigationBar, NavigationBarRight } from '#/components/NavigationBar.js';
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
import { WithdrawTokenPicker } from '#/components/Withdraw/WithdrawTokenPicker.js';
import { ModalType } from '#/configs/modalRoutes.js';
import { POLYMARKET_DEPOSIT_EVM_CHAIN_IDS } from '#/constants/ethereum.js';
import { formatTokenAmount } from '#/helpers/swap/formatSwapAmount.js';
import { captureWalletTelemetryEvent, WalletTelemetryEventId } from '#/helpers/swap/swapAnalytics.js';
import { createSwapTokenIdentityKey, isSameSwapChain, isSameSwapToken } from '#/helpers/swap/swapPairPolicy.js';
import { useEffectiveSwapWalletAddress } from '#/hooks/swap/useEffectiveSwapWalletAddress.js';
import { useGoBackAfterSelectToken } from '#/hooks/swap/useGoBackAfterSelectToken.js';
import { usePopularSwapTokens } from '#/hooks/swap/usePopularSwapTokens.js';
import { useResolvedSwapTokens } from '#/hooks/swap/useResolvedSwapTokens.js';
import { normalizeRwaSearchKeyword, useRwaTokens } from '#/hooks/swap/useRwaTokens.js';
import { useSwapSupportedChains } from '#/hooks/swap/useSwapSupportedChains.js';
import { useSearchTokens, useSwapTokens } from '#/hooks/swap/useSwapTokens.js';
import { useTransferQuickPickTokens } from '#/hooks/swap/useTransferQuickPickTokens.js';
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

const EMPTY_TOKENS: SwapToken[] = [];

function sortStockTokensByVolume(tokens: readonly SwapToken[]): SwapToken[] {
    return [...tokens].sort((left, right) => {
        const leftVolume = Number.parseFloat(left.volume24h ?? '0');
        const rightVolume = Number.parseFloat(right.volume24h ?? '0');
        return (Number.isFinite(rightVolume) ? rightVolume : 0) - (Number.isFinite(leftVolume) ? leftVolume : 0);
    });
}

function getCryptoNetworkPillClassName(selected: boolean): string {
    return cn(
        'h-8 shrink-0 rounded-full px-3 text-sm leading-5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ui-v2-text-primary focus-visible:ring-offset-2 focus-visible:ring-offset-ui-v2-surface-background',
        selected
            ? 'bg-ui-v2-surface-neutral font-semibold text-ui-v2-text-inverse'
            : 'bg-ui-v2-surface-base font-medium text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated',
    );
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

export function SelectTokenPage() {
    const searchParams = useSearch({
        from: '/swap/select-token',
    }) as Partial<SelectTokenSearch>;
    const { from, account, transferFrom, transferTo, anchor } = searchParams;
    const goBack = useGoBackAfterSelectToken(from);
    const isWithdrawPicker =
        from === SwapFromPage.BetWithdraw || (from === SwapFromPage.Transfer && account === 'predictions');

    if (isWithdrawPicker) {
        return (
            <WithdrawTokenPicker
                onBack={() => goBack({ transferFrom, transferTo, anchor })}
                onSelect={(token) => goBack({ token, transferFrom, transferTo, anchor })}
            />
        );
    }

    return <SwapSelectTokenContent searchParams={searchParams} goBack={goBack} />;
}

function SwapSelectTokenContent({
    searchParams,
    goBack,
}: {
    searchParams: Partial<SelectTokenSearch>;
    goBack: ReturnType<typeof useGoBackAfterSelectToken>;
}) {
    const { side, from, account, transferFrom, transferTo, anchor, evmOnly } = searchParams;
    const navigate = useNavigate();
    const location = useLocation();
    const setFromAmount = useSetAtom(fromAmountAtom);
    const setFromToken = useSetAtom(setFromTokenAtom);
    const setToToken = useSetAtom(setToTokenAtom);

    const fromChainId = useAtomValue(fromChainIdAtom);
    const toChainId = useAtomValue(toChainIdAtom);
    const fromAddress = useAtomValue(fromAddressAtom);
    const { fromToken, toToken } = useResolvedSwapTokens();
    const currentToken = side === 'receive' ? toToken : fromToken;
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
    const isTokenizedStockCategory = supportsTokenCategories && tokenCategory === TokenCategory.TokenizedStock;
    const cryptoSearch = isTokenizedStockCategory ? '' : search;
    const debouncedCryptoSearch = useDebouncedValue(cryptoSearch, 300);
    const normalizedStockSearch = normalizeRwaSearchKeyword(search);
    const debouncedStockSearch = useDebouncedValue(normalizedStockSearch, 300);

    // Transfer, Bet, and Perps flows transact exclusively from the Firefly embedded wallet;
    // only Swap follows the active external/override wallet context.
    const isSwapPage = !from || from === SwapFromPage.Swap;
    const isBetDeposit = from === SwapFromPage.BetDeposit;
    const isPerpsDeposit = from === SwapFromPage.PerpsDeposit;
    const isWalletDeposit = isBetDeposit || isPerpsDeposit;
    // Deposit pickers for Predictions/Perps draw from the whitelisted chain/token universe.
    const isBetPage = isWalletDeposit;
    // The transfer picker of the Tokens account swaps Trendings/Popular for the
    // U and Native quick-pick lists.
    const isTokenTransferPicker = from === SwapFromPage.Transfer && account === 'tokens';
    const { data: supportedChains, isLoading: isLoadingChains } = useSwapSupportedChains();
    const depositChainIds = useMemo(() => new Set([...POLYMARKET_DEPOSIT_EVM_CHAIN_IDS, 101]), []);
    // A Transfer into an EVM-only destination (Cards) lists no Solana chain or token.
    const isEvmOnly = from === SwapFromPage.Transfer && evmOnly === true;
    const filteredSupportedChains = useMemo(() => {
        const chains = isBetPage ? supportedChains?.filter((c) => depositChainIds.has(c.chainId)) : supportedChains;
        return isEvmOnly ? chains.filter((chain) => !isSolanaChain(chain.chainId)) : chains;
    }, [isBetPage, isEvmOnly, supportedChains, depositChainIds]);
    const stockSupportedChains = useMemo(
        () => supportedChains.filter((chain) => chain.isStockSwap === true),
        [supportedChains],
    );
    const activeCryptoChainId = selectedChainId;
    const cryptoSearchChainIds = useMemo(
        () =>
            activeCryptoChainId === null
                ? filteredSupportedChains.map((chain) => chain.chainId)
                : [activeCryptoChainId],
        [activeCryptoChainId, filteredSupportedChains],
    );
    const stockNetworkOptions = useMemo(
        () => stockSupportedChains.map((chain) => ({ id: chain.chainId, name: chain.chainName })),
        [stockSupportedChains],
    );
    const activeStockChainId = selectedStockChainId;
    const stockBalanceWalletChainId = activeStockChainId ?? currentChainId;
    const stockWalletAddress = useEffectiveSwapWalletAddress(side ?? 'pay', stockBalanceWalletChainId);
    const currentTokenIdentity = currentToken ? createSwapTokenIdentityKey(currentToken) : null;

    useEffect(() => {
        if (!supportsTokenCategories || !currentTokenIdentity) return;
        setTokenCategory(currentToken?.isStockToken === true ? TokenCategory.TokenizedStock : TokenCategory.Crypto);
    }, [currentToken?.isStockToken, currentTokenIdentity, supportsTokenCategories]);

    const {
        myTokens: rawMyTokens,
        recentTokens: rawRecentTokens,
        trendingTokens: rawTrendingTokensForSwap,
        isLoading,
    } = useSwapTokens({
        enabled: !isLoadingChains,
        chainId: activeCryptoChainId ?? undefined,
        walletScope: isSwapPage ? 'swap' : 'embedded',
        selectedWalletAddress: isSwapPage ? effectiveWalletAddress : undefined,
        currentChainId: isSwapPage ? currentChainId : undefined,
        hideTrending: isBetPage || isTokenTransferPicker,
        hideRecent: isWalletDeposit,
        supportedChains,
    });
    // Shown wherever Trendings is: the whitelisted deposit/withdraw pickers list neither.
    const { data: popularTokens = EMPTY_TOKENS, isLoading: isLoadingPopularTokens } = usePopularSwapTokens({
        chainId: activeCryptoChainId,
        supportedChains,
        enabled: !isLoadingChains && !isBetPage && !isTokenTransferPicker,
    });
    const {
        uTokens: transferUTokens,
        nativeTokens: transferNativeTokens,
        isLoading: isLoadingTransferQuickPick,
    } = useTransferQuickPickTokens({
        chainId: activeCryptoChainId,
        supportedChains,
        enabled: !isLoadingChains && isTokenTransferPicker,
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
        () => rawTrendingTokensForSwap?.filter((token) => token.isStockToken !== true) || [],
        [rawTrendingTokensForSwap],
    );

    const { data: rawSearchResults = [], isLoading: isSearching } = useSearchTokens(
        isTokenizedStockCategory ? '' : debouncedCryptoSearch,
        cryptoSearchChainIds,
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
            if (from && from !== SwapFromPage.Swap) {
                goBack({
                    token: { address: token.address, chainId: token.chainId },
                    transferFrom,
                    transferTo,
                    anchor,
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
                const selectionAccepted = setFromToken({ address: token.address, chainId: token.chainId, token });
                if (!selectionAccepted) return;
                if (isTokenChanged) {
                    setFromAmount('');
                }
                if (currentIsSolana !== newIsSolana) {
                    setSelectedPayWallet(null);
                }
            } else {
                const currentIsSolana = isSolanaChain(toChainId);
                const newIsSolana = isSolanaChain(token.chainId);
                const selectionAccepted = setToToken({ address: token.address, chainId: token.chainId, token });
                if (!selectionAccepted) return;
                if (currentIsSolana !== newIsSolana) {
                    setSelectedReceiveWallet(null);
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
            transferFrom,
            transferTo,
            anchor,
        ],
    );

    // Filter by search and selected chain
    const filterTokens = useCallback(
        (tokens: SwapToken[]) => {
            let filtered = tokens.filter(
                (token) => token.isStockToken !== true && !(isEvmOnly && isSolanaChain(token.chainId)),
            );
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
        [activeCryptoChainId, isEvmOnly, search],
    );

    const filteredMyTokens = useMemo(() => filterTokens(myTokens), [filterTokens, myTokens]);
    const filteredRecentTokens = useMemo(() => filterTokens(recentTokens), [filterTokens, recentTokens]);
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

    // A token is listed once: Popular skips what the sections above it show, Trendings skips Popular.
    const filteredPopularTokens = useMemo(() => {
        const listed = new Set([...visibleMyTokens, ...filteredRecentTokens].map(createSwapTokenIdentityKey));
        return filterTokens(popularTokens).filter((token) => !listed.has(createSwapTokenIdentityKey(token)));
    }, [filterTokens, popularTokens, visibleMyTokens, filteredRecentTokens]);
    const filteredTrendingTokens = useMemo(() => {
        const popular = new Set(filteredPopularTokens.map(createSwapTokenIdentityKey));
        return filterTokens(trendingTokens).filter((token) => !popular.has(createSwapTokenIdentityKey(token)));
    }, [filterTokens, trendingTokens, filteredPopularTokens]);
    // The transfer picker's U/Native lists follow the same listed-once rule.
    const filteredTransferUTokens = useMemo(() => {
        const listed = new Set([...visibleMyTokens, ...filteredRecentTokens].map(createSwapTokenIdentityKey));
        return filterTokens(transferUTokens).filter((token) => !listed.has(createSwapTokenIdentityKey(token)));
    }, [filterTokens, transferUTokens, visibleMyTokens, filteredRecentTokens]);
    const filteredTransferNativeTokens = useMemo(() => {
        const listed = new Set(
            [...visibleMyTokens, ...filteredRecentTokens, ...filteredTransferUTokens].map(createSwapTokenIdentityKey),
        );
        return filterTokens(transferNativeTokens).filter((token) => !listed.has(createSwapTokenIdentityKey(token)));
    }, [filterTokens, transferNativeTokens, visibleMyTokens, filteredRecentTokens, filteredTransferUTokens]);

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

    const handleStockNetworkChange = useCallback((chainId: string | number | null) => {
        setSelectedStockChainId(typeof chainId === 'number' ? chainId : null);
    }, []);

    const handleCryptoNetworkChange = useCallback((chainId: number | null) => {
        setSelectedChainId(chainId);
    }, []);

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

    // Cap the chain dropdown to the space actually visible below (or above) its
    // anchor. The static max-h-[70vh] lets the menu run past the viewport when
    // the anchor sits low in a tall viewport — the content then never overflows
    // the menu itself, and the page shell (h-screen overflow-hidden) never
    // scrolls, leaving the tail chains unreachable.
    const [chainMenuStyle, setChainMenuStyle] = useState<CSSProperties>();
    useLayoutEffect(() => {
        if (!showChainMenu || !chainMenuRef.current) return;

        const anchor = chainMenuRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - anchor.bottom - 8;
        if (spaceBelow >= 240) {
            setChainMenuStyle({ maxHeight: Math.min(spaceBelow, Math.round(window.innerHeight * 0.7)) });
        } else {
            setChainMenuStyle({
                top: 'auto',
                bottom: '100%',
                marginTop: 0,
                marginBottom: 4,
                maxHeight: Math.max(anchor.top - 8, 240),
            });
        }
    }, [showChainMenu, isTokenizedStockCategory]);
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
    const isDebouncingCryptoSearch = cryptoSearchMode && search !== debouncedCryptoSearch;
    const isDebouncingStockSearch = stockSearchMode && normalizedStockSearch !== debouncedStockSearch;
    const pageIsLoading = isTokenizedStockCategory
        ? stockSearchMode
            ? isDebouncingStockSearch || isSearchingStockTokens
            : isLoadingChains || isLoadingStockTokens || isLoadingSameStock
        : cryptoSearchMode
          ? isLoadingChains || isDebouncingCryptoSearch || isSearching
          : isLoading || isLoadingChains || isLoadingPopularTokens || isLoadingTransferQuickPick;
    const hasNoResults = isTokenizedStockCategory
        ? stockSearchMode
            ? !pageIsLoading && stockSearchItems.length === 0
            : !pageIsLoading &&
              sameStockItems.length === 0 &&
              ownedStockItems.length === 0 &&
              trendingStockItems.length === 0
        : cryptoSearchMode
          ? !pageIsLoading && filteredSearchResults.length === 0
          : !isLoading &&
            visibleMyTokens.length === 0 &&
            foldedMyTokens.length === 0 &&
            filteredRecentTokens.length === 0 &&
            filteredPopularTokens.length === 0 &&
            filteredTrendingTokens.length === 0 &&
            filteredTransferUTokens.length === 0 &&
            filteredTransferNativeTokens.length === 0;
    const criticalStockError = stockSearchMode ? stockSearchError : stockListError;
    const partialStockError = stockSearchMode ? stockBalancesError : (sameStockError ?? stockBalancesError);
    const blockingStockError = resolveStockSelectorBlockingError(criticalStockError, partialStockError, hasNoResults);
    const cryptoSectionTitleClassName =
        'flex h-9 items-center px-4 text-sm font-medium leading-5 text-ui-v2-text-subdued';

    return (
        <main className="ui-v2 flex h-screen w-full flex-col overflow-hidden bg-ui-v2-surface-background">
            <div className="shrink-0 bg-ui-v2-surface-background">
                <NavigationBar
                    onBack={() => goBack({ transferFrom, transferTo })}
                    className="h-12 text-[18px] leading-[26px] text-ui-v2-text-primary [&_button]:hover:bg-ui-v2-surface-elevated [&_button]:focus-visible:ring-ui-v2-text-primary"
                >
                    {isBetDeposit ? <Trans>Fund via Firefly Wallet</Trans> : <Trans>Select Token</Trans>}
                    {isBetDeposit ? (
                        <NavigationBarRight>
                            <IconButton
                                icon={QrcodeIcon}
                                label={t`Deposit via QR code`}
                                size="lg"
                                className="text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated active:bg-ui-v2-surface-elevated"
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
                            />
                        </NavigationBarRight>
                    ) : null}
                </NavigationBar>

                <div className="flex flex-col gap-2 px-4 pt-2">
                    <div className="flex h-11 items-center gap-2 rounded-[22px] bg-ui-v2-surface-base px-2.5">
                        <SearchIcon width={20} height={20} className="shrink-0 text-ui-v2-text-secondary" />
                        <input
                            type="text"
                            placeholder={t`Search symbol or contract`}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-full min-w-0 flex-1 border-none bg-transparent text-medium font-medium leading-[22px] text-ui-v2-text-primary outline-none placeholder:text-ui-v2-text-disabled focus:ring-0"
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
                            />
                            {showChainMenu ? (
                                <div
                                    className="no-scrollbar absolute right-4 top-full z-20 mt-1 max-h-[70vh] min-w-[200px] overflow-y-auto rounded-xl bg-ui-v2-surface-base shadow-[0_8px_64px_0_rgba(0,0,0,0.1)]"
                                    style={chainMenuStyle}
                                >
                                    <button
                                        type="button"
                                        className="flex w-full items-center gap-2 px-4 py-[11px] text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated"
                                        onClick={() => {
                                            setSelectedStockChainId(null);
                                            setShowChainMenu(false);
                                        }}
                                    >
                                        <GlobeIcon className="size-6" />
                                        <span className="text-sm font-semibold">
                                            <Trans>All networks</Trans>
                                        </span>
                                        {activeStockChainId === null ? (
                                            <CheckCircleIcon variant="filled" className="ml-auto size-6" />
                                        ) : null}
                                    </button>
                                    <div className="h-px bg-line" />
                                    {stockSupportedChains.map((chain) => (
                                        <button
                                            key={chain.chainId}
                                            type="button"
                                            className="flex w-full items-center gap-2 px-4 py-[11px] text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated"
                                            onClick={() => {
                                                setSelectedStockChainId(chain.chainId);
                                                setShowChainMenu(false);
                                            }}
                                        >
                                            <ChainIcon chainId={chain.chainId} icon={chain.logoUrl} size={24} />
                                            <span className="truncate text-sm font-semibold">{chain.chainName}</span>
                                            {activeStockChainId !== null &&
                                            isSameSwapChain(activeStockChainId, chain.chainId) ? (
                                                <CheckCircleIcon variant="filled" className="ml-auto size-6" />
                                            ) : null}
                                        </button>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <div className="flex h-12 items-center gap-1.5">
                            <div className="relative flex-1 overflow-hidden">
                                <div ref={scrollRef} className="no-scrollbar flex gap-2 overflow-x-auto">
                                    <button
                                        type="button"
                                        data-chain-id="all"
                                        onClick={() => handleCryptoNetworkChange(null)}
                                        className={getCryptoNetworkPillClassName(activeCryptoChainId === null)}
                                    >
                                        <Trans>All</Trans>
                                    </button>
                                    {filteredSupportedChains.map((chain) => (
                                        <button
                                            key={chain.chainId}
                                            type="button"
                                            data-chain-id={chain.chainId}
                                            onClick={() =>
                                                handleCryptoNetworkChange(
                                                    activeCryptoChainId === chain.chainId ? null : chain.chainId,
                                                )
                                            }
                                            className={getCryptoNetworkPillClassName(
                                                activeCryptoChainId === chain.chainId,
                                            )}
                                        >
                                            {chain.chainName}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div ref={chainMenuRef} className="relative shrink-0">
                                <IconButton
                                    icon={GlobeIcon}
                                    label={t`Choose a network`}
                                    aria-expanded={showChainMenu}
                                    className="relative z-10 bg-ui-v2-surface-background text-ui-v2-text-primary shadow-[-4px_0_4px_rgba(0,0,0,0.08)] hover:bg-ui-v2-surface-elevated active:bg-ui-v2-surface-elevated"
                                    onClick={() => setShowChainMenu(!showChainMenu)}
                                />
                                {showChainMenu ? (
                                    <div
                                        className="no-scrollbar absolute right-0 top-full z-20 mt-1 max-h-[70vh] min-w-[200px] overflow-y-auto rounded-xl bg-ui-v2-surface-base shadow-[0_8px_64px_0_rgba(0,0,0,0.1)]"
                                        style={chainMenuStyle}
                                    >
                                        <button
                                            type="button"
                                            className="flex w-full items-center gap-2 px-4 py-[11px] text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated"
                                            onClick={() => {
                                                handleCryptoNetworkChange(null);
                                                setShowChainMenu(false);
                                            }}
                                        >
                                            <GlobeIcon className="size-6" />
                                            <span className="text-sm font-semibold">
                                                <Trans>All networks</Trans>
                                            </span>
                                            {activeCryptoChainId === null ? (
                                                <CheckCircleIcon variant="filled" className="ml-auto size-6" />
                                            ) : null}
                                        </button>
                                        <div className="h-px bg-line" />
                                        {filteredSupportedChains.map((chain) => (
                                            <button
                                                key={chain.chainId}
                                                type="button"
                                                className="flex w-full items-center gap-2 px-4 py-[11px] text-ui-v2-text-primary hover:bg-ui-v2-surface-elevated"
                                                onClick={() => {
                                                    handleCryptoNetworkChange(chain.chainId);
                                                    setShowChainMenu(false);
                                                }}
                                            >
                                                <ChainIcon chainId={chain.chainId} icon={chain.logoUrl} size={24} />
                                                <span className="truncate text-sm font-semibold">
                                                    {chain.chainName}
                                                </span>
                                                {activeCryptoChainId === chain.chainId ? (
                                                    <CheckCircleIcon variant="filled" className="ml-auto size-6" />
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
                        hideTrending={isWalletDeposit || isTokenTransferPicker}
                        hideRecent={isWalletDeposit || isTokenizedStockCategory}
                    />
                ) : isTokenizedStockCategory && blockingStockError ? (
                    <StockTokenLoadError onRetry={() => void refetchStockTokens()} />
                ) : hasNoResults ? (
                    <NoResultsFallback
                        size="md"
                        illustration={NoDataIllustration}
                        message={isSearchMode ? t`No tokens found` : t`No tokens`}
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
                    <div className="flex flex-col gap-2">
                        {visibleMyTokens.length > 0 || foldedMyTokens.length > 0 ? (
                            <div className="flex flex-col">
                                {isWalletDeposit ? null : (
                                    <div className={cryptoSectionTitleClassName}>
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
                                        className="ml-4 flex h-9 items-center gap-1.5 self-start rounded-full bg-ui-v2-surface-elevated px-3 text-ui-v2-text-secondary outline-none hover:bg-ui-v2-surface-base focus-visible:ring-2 focus-visible:ring-ui-v2-text-primary"
                                    >
                                        <span className="text-medium font-medium leading-[22px]">
                                            {showFolded ? t`Hide assets < 1 USD` : t`Show assets < 1 USD`}
                                        </span>
                                        {showFolded ? (
                                            <ChevronUpIcon width={14} height={14} />
                                        ) : (
                                            <ChevronDownIcon width={14} height={14} />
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
                                <div className={cryptoSectionTitleClassName}>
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

                        {(isTokenTransferPicker
                            ? [...filteredTransferUTokens, ...filteredTransferNativeTokens]
                            : filteredPopularTokens
                        ).length > 0 ? (
                            <div className="flex flex-col">
                                <div className={cryptoSectionTitleClassName}>
                                    <Trans>Popular</Trans>
                                </div>
                                {(isTokenTransferPicker
                                    ? [...filteredTransferUTokens, ...filteredTransferNativeTokens]
                                    : filteredPopularTokens
                                ).map((token) => (
                                    <TrendingTokenItem
                                        key={`popular-${token.chainId}-${token.address}`}
                                        token={token}
                                        metric="price"
                                        onClick={() => handleSelect(token)}
                                    />
                                ))}
                            </div>
                        ) : null}

                        {!isTokenTransferPicker && filteredTrendingTokens.length > 0 ? (
                            <div className="flex flex-col">
                                <div className={cryptoSectionTitleClassName}>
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
        <LoadErrorFallback
            role="alert"
            size="md"
            message={<Trans>Failed to load tokenized stocks</Trans>}
            description={<Trans>Check your connection and try again.</Trans>}
            onRetry={onRetry}
        />
    );
}

function StockTokenPartialError({ onRetry }: StockTokenErrorProps) {
    return (
        <div
            role="status"
            className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-xl bg-ui-v2-surface-elevated px-3 py-2"
        >
            <span className="text-xs font-medium text-ui-v2-text-tertiary">
                <Trans>Some token data could not be loaded.</Trans>
            </span>
            <button
                type="button"
                onClick={onRetry}
                className="shrink-0 text-xs font-semibold text-ui-v2-text-primary outline-none focus-visible:underline"
            >
                <Trans>Try again</Trans>
            </button>
        </div>
    );
}

function SkeletonRow() {
    return (
        <div className="flex h-16 items-center gap-2.5 px-4">
            <div className="size-10 shrink-0 rounded-[20px] bg-ui-v2-surface-elevated" />
            <div className="flex flex-1 items-start justify-between">
                <div className="flex flex-col gap-1">
                    <div className="h-3 w-24 rounded-lg bg-ui-v2-surface-elevated" />
                    <div className="h-3 w-12 rounded-lg bg-ui-v2-surface-elevated" />
                </div>
                <div className="h-3 w-24 rounded-lg bg-ui-v2-surface-elevated" />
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
        <div className="flex flex-col gap-2">
            <div className="flex flex-col">
                <div className="flex h-9 items-center px-4 text-sm font-medium leading-5 text-ui-v2-text-subdued">
                    <Trans>Your tokens</Trans>
                </div>
                <SkeletonRow />
                <SkeletonRow />
            </div>
            {!hideTrending ? (
                <div className="flex flex-col">
                    <div className="flex h-9 items-center px-4 text-sm font-medium leading-5 text-ui-v2-text-subdued">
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
            className="flex h-16 w-full items-center gap-2.5 px-4 text-left outline-none transition-colors hover:bg-ui-v2-surface-elevated focus-visible:bg-ui-v2-surface-elevated focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ui-v2-text-primary"
        >
            <TokenIcon
                icon={token.logoURI}
                symbol={token.symbol}
                name={token.name}
                chainId={token.chainId}
                networkType={token.networkType}
                size={40}
                badgeSize={14}
                className="shrink-0 [&>span:first-child]:bg-ui-v2-surface-neutral [&>span:first-child]:text-ui-v2-text-inverse"
                badgeClassName="ui-v2-token-badge"
            />
            <div className="flex min-w-0 flex-1 flex-col items-start">
                <span className="truncate text-medium font-semibold leading-[22px] text-ui-v2-text-primary">
                    {token.name}
                </span>
                <span className="truncate font-mono text-xs font-medium leading-4 text-ui-v2-text-tertiary">
                    {subtitle}
                </span>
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
                <span className="shrink-0 text-right font-mono text-medium font-medium leading-[22px] text-ui-v2-text-primary">
                    {formattedUsdValue}
                </span>
            ) : null}
        </TokenItemBase>
    );
});

interface TrendingTokenItemProps extends TokenItemProps {
    /** The figure above the 24h change: the market cap, or the price for tokens listed without one. */
    metric?: 'marketCap' | 'price';
}

const TrendingTokenItem = memo(function TrendingTokenItem({
    token,
    onClick,
    metric = 'marketCap',
}: TrendingTokenItemProps) {
    const truncatedAddress = formatTokenAddress(token.address);
    const headline =
        metric === 'price'
            ? token.price
                ? formatTokenUSD(token.price)
                : null
            : token.marketCapUsd
              ? formatMarketCap(parseFloat(token.marketCapUsd))
              : null;
    const priceChange = token.priceChange24h
        ? `${parseFloat(token.priceChange24h) >= 0 ? '+' : ''}${parseFloat(token.priceChange24h).toFixed(2)}%`
        : null;
    const isPriceDown = token.priceChange24h ? Number.parseFloat(token.priceChange24h) < 0 : false;

    const subtitle = `${token.symbol}\u{FF5C}${truncatedAddress}`;

    return (
        <TokenItemBase token={token} onClick={onClick} subtitle={subtitle}>
            {headline || priceChange ? (
                <div className="flex shrink-0 flex-col items-end font-mono">
                    {headline ? (
                        <span className="text-right text-medium font-medium leading-[22px] text-ui-v2-text-primary">
                            {headline}
                        </span>
                    ) : null}
                    {priceChange ? (
                        <span
                            className={cn(
                                'text-right text-xs font-medium leading-4',
                                isPriceDown ? 'text-ui-v2-text-danger' : 'text-ui-v2-text-success',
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

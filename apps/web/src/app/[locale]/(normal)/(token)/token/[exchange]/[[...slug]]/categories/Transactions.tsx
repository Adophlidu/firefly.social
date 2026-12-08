'use client';

import { useRouter } from '@bprogress/next';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { Source } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { solana as solanaMainnetChain } from '@dimensiondev/web3/chains/sol';
import { ETH_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { Trans } from '@lingui/react/macro';
import { compact } from 'lodash-es';
import { type ReadonlyURLSearchParams, useSearchParams } from 'next/navigation.js';
import { type HTMLProps, memo, Suspense, useCallback, useContext, useMemo, useState, useTransition } from 'react';

import TokenPageLoading from '#/app/[locale]/(normal)/(token)/token/[exchange]/[[...slug]]/loading.js';
import { NoSSR } from '#/components/NoSSR.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';
import { SwapTimeline, type SwapTimelineProps } from '#/components/Swap/SwapTimeline.js';
import { useMyTradeWallets } from '#/components/TokenProfile/useMyTradeWallets.js';
import { useTokenPerpsCoin } from '#/components/TokenProfile/useTokenPerpsCoin.js';
import { TokenTransactions, type TokenTransactionsProps } from '#/components/Transactions/TokenTransactions.js';
import { TradesTypeFilter } from '#/components/Transactions/TradesTypeFilter.js';
import { TokenContext } from '#/contexts/TokenContext.js';
import { Link } from '#/esm/Link.js';
import { usePathname } from '#/esm/navigation.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { getWalletProfileAvatar } from '#/helpers/getWalletProfileAvatar.js';
import { swapActivityToTradeRecord } from '#/helpers/swapActivityToTradeRecord.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useTokenDetailProfileClickCapture } from '#/hooks/useTokenDetailProfileClickCapture.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';
import type { SwapActivity } from '#/providers/types/Firefly.js';
import { TradesFilterNamespace } from '#/store/useTradesTypeFilterStore.js';

function resolveTab(pathname: string, params: ReadonlyURLSearchParams, category: string) {
    const newParams = new URLSearchParams(params);
    newParams.set('tx', category);
    return `${pathname}?${newParams.toString()}`;
}

interface Props extends HTMLProps<HTMLDivElement>, Pick<SwapTimelineProps, 'chainId' | 'tokenAddress'> {
    token: CoinGeckoToken | null | undefined;
    trader: string | undefined;
    traderName: string | undefined;
}

export const Transactions = memo<Props>(function Transactions({
    chainId,
    tokenAddress = ETH_NATIVE_TOKEN_ADDRESS,
    token,
    trader,
    traderName,
    ...props
}) {
    const isLogin = useIsLoginFirefly();
    const myWallets = useMyTradeWallets();
    const isMyOwnWallet = [...myWallets.evm, ...myWallets.solana].some((address) => isSameAddress(trader, address));
    const { onClickCapture } = useTokenDetailProfileClickCapture();
    const subcategories = useMemo(() => {
        const list = [
            { value: 'following', label: <Trans>Following</Trans> },
            { value: 'mine', label: <Trans>My Trades</Trans> },
        ];
        if (!trader || isMyOwnWallet) return list;
        return [
            {
                value: 'trader',
                label: traderName || formatAddress(trader, 4),
            },
            ...list,
        ];
    }, [isMyOwnWallet, trader, traderName]);
    const [isPending, startTransition] = useTransition();
    const router = useRouter();

    // Swaps of a Solana token come from Solana wallets; everything else, perps included, from EVM ones.
    const mySwapWallets = chainId === solanaMainnetChain.id ? myWallets.solana : myWallets.evm;
    const pathname = usePathname();
    const params = useSearchParams();
    const [pendingCategory, setPendingCategory] = useState<string>();
    const subcategory =
        (isPending && pendingCategory) || (isMyOwnWallet ? 'mine' : params.get('tx') || subcategories[0].value);
    const isFollowing = subcategory === 'following';
    const isTrader = subcategory === 'trader';

    const { setTradeRecords } = useContext(TokenContext);
    const [traderAvatar, setTraderAvatar] = useState<string>();
    const handleActivitiesUpdate = useCallback(
        (data: SwapActivity[] | undefined) => {
            const records =
                data?.length && chainId !== undefined
                    ? compact(data.map((activity) => swapActivityToTradeRecord(activity, tokenAddress, chainId)))
                    : EMPTY_LIST;
            setTradeRecords(records);
            if (isTrader && data?.length) setTraderAvatar(getWalletProfileAvatar(data[0].displayInfo));
        },
        [chainId, setTradeRecords, tokenAddress, isTrader],
    );
    const timelineProps: Omit<SwapTimelineProps, 'isFollowing' | 'address'> = {
        chainId,
        tokenAddress,
        onActivitiesUpdate: handleActivitiesUpdate,
        ignoreFilters: true,
    };
    // A token with its own Hyperliquid market lists that market's perps trades among the swaps.
    const perpsCoin = useTokenPerpsCoin(token);
    const mixedProps: Pick<TokenTransactionsProps, 'chainId' | 'tokenAddress' | 'onSwapActivitiesUpdate'> = {
        chainId,
        tokenAddress,
        onSwapActivitiesUpdate: handleActivitiesUpdate,
    };
    const traderWallets = useMemo(() => (trader ? [trader] : []), [trader]);
    const traderPerpsWallets = useMemo(() => (trader && isValidAddressEthereum(trader) ? [trader] : []), [trader]);
    const hasMyWallets = mySwapWallets.length > 0 || (!!perpsCoin && myWallets.evm.length > 0);

    return (
        <div {...props} onClickCapture={onClickCapture} className={cn('flex grow flex-col gap-2', props.className)}>
            <div className="flex shrink-0 items-center justify-between gap-2">
                <Tabs value={subcategory} onChange={() => {}} variant="filled" className="min-w-0">
                    {subcategories.map((x) => (
                        <Tab
                            key={x.value}
                            component={Link}
                            value={x.value}
                            href={resolveTab(pathname, params, x.value)}
                            replace
                            prefetch={false}
                            shallow
                            onClick={(e) => {
                                e.preventDefault();
                                setPendingCategory(x.value);
                                startTransition(() => {
                                    router.replace(resolveTab(pathname, params, x.value), { showProgress: false });
                                });
                            }}
                        >
                            {x.value === 'trader' && trader ? (
                                <Avatar
                                    size={15}
                                    alt={trader}
                                    src={traderAvatar || getStampAvatarByProfileId(Source.Wallet, trader)}
                                />
                            ) : null}
                            {x.label}
                        </Tab>
                    ))}
                </Tabs>
                {perpsCoin ? <TradesTypeFilter namespace={TradesFilterNamespace.Token} hideChainFilter /> : null}
            </div>
            {/*
                The transactions feed is viewer/login-dependent (Following/Mine) and is never
                prefetched by the token layout. SwapTimeline drives a useSuspenseInfiniteQuery
                with networkMode: 'always'; letting it suspend on the server would re-run the
                swap-timeline fetch, and a rejecting endpoint would crash the Suspense boundary
                (React #419). Render client-only so the server never issues the query — same
                rationale as the profile feed's Twitter/no-prefetch branch.
            */}
            <NoSSR>
                <Suspense
                    fallback={
                        <div className="flex grow flex-col">
                            <TokenPageLoading />
                        </div>
                    }
                >
                    {isFollowing ? (
                        perpsCoin ? (
                            <TokenTransactions
                                following
                                coin={perpsCoin}
                                {...mixedProps}
                                NoResultsFallbackProps={{
                                    illustration: false,
                                    message: <Trans>No one you follow has traded this token</Trans>,
                                }}
                            />
                        ) : (
                            <SwapTimeline
                                isFollowing
                                {...timelineProps}
                                listSubScope={`${chainId}-${tokenAddress}-following`}
                                NoResultsFallbackProps={{
                                    illustration: false,
                                    message: <Trans>No one you follow has traded this token</Trans>,
                                }}
                            />
                        )
                    ) : subcategory === 'mine' || isMyOwnWallet ? (
                        !isLogin ? (
                            <NotLoginFallback source={Source.Swap} />
                        ) : myWallets.isLoading ? (
                            <div className="flex grow flex-col">
                                <TokenPageLoading />
                            </div>
                        ) : !hasMyWallets ? (
                            // Signed in with no wallet bound on this network: nothing to ask the feeds for.
                            <NoResultsFallback
                                illustration={false}
                                message={<Trans>You haven&apos;t traded this token</Trans>}
                            />
                        ) : perpsCoin ? (
                            <TokenTransactions
                                following={false}
                                coin={perpsCoin}
                                swapAddresses={mySwapWallets}
                                perpsAddresses={myWallets.evm}
                                {...mixedProps}
                                NoResultsFallbackProps={{
                                    illustration: false,
                                    message: <Trans>You haven&apos;t traded this token</Trans>,
                                }}
                            />
                        ) : (
                            <SwapTimeline
                                address={mySwapWallets}
                                {...timelineProps}
                                listSubScope={`${chainId}-${tokenAddress}-${mySwapWallets.join()}`}
                                NoResultsFallbackProps={{
                                    illustration: false,
                                    message: <Trans>You haven&apos;t traded this token</Trans>,
                                }}
                            />
                        )
                    ) : subcategory === 'trader' && trader ? (
                        perpsCoin ? (
                            <TokenTransactions
                                following={false}
                                coin={perpsCoin}
                                swapAddresses={traderWallets}
                                perpsAddresses={traderPerpsWallets}
                                {...mixedProps}
                                NoResultsFallbackProps={{
                                    illustration: false,
                                    message: <Trans>No trade records</Trans>,
                                }}
                            />
                        ) : (
                            <SwapTimeline
                                address={trader}
                                {...timelineProps}
                                listSubScope={`${chainId}-${tokenAddress}-${trader}`}
                                NoResultsFallbackProps={{
                                    illustration: false,
                                    message: <Trans>No trade records</Trans>,
                                }}
                            />
                        )
                    ) : null}
                </Suspense>
            </NoSSR>
        </div>
    );
});

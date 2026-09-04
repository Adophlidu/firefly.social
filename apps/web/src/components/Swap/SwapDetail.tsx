'use client';

import ExportIcon from '@dimensiondev/assets/export.svg';
import MoreIcon from '@dimensiondev/assets/more-circle.svg';
import { Source } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { EnsName } from '@dimensiondev/ui/EnsName';
import { Loading } from '@dimensiondev/ui/Loading';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatPrice, renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { chains, isSolanaChain } from '@dimensiondev/web3/chains';
import { formatAddress } from '@dimensiondev/web3/utils';
import { Select, Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import { first } from 'lodash-es';
import { notFound, useSearchParams } from 'next/navigation.js';
import { memo, useRef } from 'react';
import type { Address } from 'viem';

import { AddressLink, TxLink } from '#/app/[locale]/(normal)/tx/[chain_id]/[hash]/components/TxLink.js';
import { Comeback } from '#/components/Comeback.js';
import { Image } from '#/components/Image.js';
import { Link } from '#/components/Link.js';
import { NoSSR } from '#/components/NoSSR.js';
import { SwapActions } from '#/components/Swap/SwapActions.js';
import { SwapActivityHeader } from '#/components/Swap/SwapActivityHeader.js';
import { WalletBaseMoreAction } from '#/components/WalletBaseMoreAction.js';
import { getEnsNameFromDisplayInfo } from '#/helpers/getEnsNameFromDisplayInfo.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isIntentSwapDetail } from '#/helpers/isIntentSwapDetail.js';
import { resolveExplorerLink } from '#/helpers/resolveExplorerLink.js';
import {
    getSafeSwapDisplayLabel,
    getSwapTokenAddress,
    getSwapTokenIdentity,
    resolveSwapActivityPresentation,
} from '#/helpers/resolveSwapActivityPresentation.js';
import {
    isSwapIntentActivity,
    resolveSwapActivityStatus,
    resolveSwapDetailRefetchInterval,
    shouldKeepSwapDetailPending,
} from '#/helpers/resolveSwapActivityStatus.js';
import { resolveTokenPageUrl } from '#/helpers/resolveTokenPageUrl.js';
import { getSwapActivityByHash } from '#/providers/firefly/endpoint/getSwapActivityByHash.js';
import type { SwapToken } from '#/providers/types/Firefly.js';

interface SwapDetailTokenCardProps {
    token: SwapToken | null;
    chainId: number;
    owner: string;
    traderName?: string;
    direction: 'pay' | 'receive';
}

function SwapDetailTokenCard({ token, chainId, owner, traderName, direction }: SwapDetailTokenCardProps) {
    if (!token) return null;

    const symbol = getSafeSwapDisplayLabel(token.symbol);
    const name = getSafeSwapDisplayLabel(token.name) ?? symbol;
    const address = getSwapTokenAddress(token);
    const identity = getSwapTokenIdentity(token);
    if (!identity) return null;

    return (
        <Link
            href={resolveTokenPageUrl({
                identity,
                chainId,
                trader: owner,
                traderName,
                address,
            })}
            className="flex items-center gap-2 rounded-lg bg-bg p-3"
        >
            {token.logo ? (
                <Image src={token.logo} alt={symbol ?? ''} className="size-8 rounded-full" width={32} height={32} />
            ) : (
                <div className="flex size-8 items-center justify-center rounded-full bg-bg text-second">
                    {first(symbol ?? name ?? '')}
                </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-base font-medium leading-5 text-lightMain">
                        {name ?? '—'}
                    </span>
                    {token.amount_num ? (
                        <span
                            className={classNames('shrink-0 text-base leading-5', {
                                'text-success': direction === 'receive',
                            })}
                        >
                            {direction === 'pay' ? '- ' : '+ '}
                            {renderShrankPrice(formatPrice(token.amount_num) ?? '')}
                        </span>
                    ) : null}
                </div>

                <div className="flex items-center justify-between gap-2 text-second">
                    <span className="min-w-0 truncate text-sm leading-[18px]">{symbol ?? '—'}</span>
                    <span className="shrink-0 text-sm leading-[18px]">{formatTokenUSD(token.amount_usd)}</span>
                </div>
            </div>
        </Link>
    );
}

interface SwapDetailProps {
    chainId: number;
    hash: string;
}

export const SwapDetail = memo<SwapDetailProps>(function SwapDetail({ chainId, hash }) {
    const searchParams = useSearchParams();
    const polling = searchParams.get('polling') === 'true';
    const isIntent = isIntentSwapDetail(searchParams.get('intent'), searchParams.get('is_intent'));

    // Bounds polling by wall-clock from this mount, so a revisit within the query cache's lifetime
    // gets a fresh window rather than inheriting a spent one.
    const mountedAtRef = useRef(Date.now());

    const { data: activity, isLoading } = useQuery({
        queryKey: ['swap-detail', hash, chainId, polling, isIntent],
        queryFn: () => getSwapActivityByHash(hash, chainId, { waitForToken: false, isIntent }),
        refetchInterval: (query) =>
            resolveSwapDetailRefetchInterval({
                activity: query.state.data,
                polling,
                isIntent,
                elapsedMs: Date.now() - mountedAtRef.current,
            }),
        retry: 8,
    });

    const elapsedMs = Date.now() - mountedAtRef.current;

    if (isLoading || shouldKeepSwapDetailPending({ activity, polling, isIntent, elapsedMs })) {
        return (
            <div className="flex flex-col">
                <div className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-line bg-primaryBottom px-4">
                    <div className="flex min-w-0 items-center gap-7">
                        <Comeback className="cursor-pointer text-lightMain" />
                        <span className="min-w-0 truncate text-xl font-bold text-lightMain">
                            <Trans>Transaction</Trans>
                        </span>
                    </div>
                </div>
                <div className="p-4">
                    <Loading />
                </div>
            </div>
        );
    }

    if (!activity) {
        notFound();
    }

    const addressName = formatAddress(activity.owner ?? '', 4);
    const profileUrl = activity.owner ? getProfileUrl({ source: Source.Wallet, profileId: activity.owner }) : '';

    // The backend reports Solana as 501, which no EVM chain list knows about.
    const isSolana = isSolanaChain(activity.chain_id);
    const chain = isSolana ? null : chains.find((x) => x.id === activity.chain_id);
    const isIntentActivity = isSwapIntentActivity(activity, isIntent);
    const explorerLink = isIntentActivity
        ? null
        : isSolana
          ? `https://solscan.io/tx/${activity.hash}`
          : resolveExplorerLink(activity.chain_id, activity.hash, 'tx');
    const ensHandle = getEnsNameFromDisplayInfo(activity, activity.owner);
    const txStatus = resolveSwapActivityStatus(activity);
    const isFailed = txStatus === 'fail';
    const presentation = resolveSwapActivityPresentation(activity, { surface: 'detail' });

    if (!presentation) {
        notFound();
    }

    const avatar = (
        <Avatar
            alt={activity.owner}
            className="size-10 shrink-0 rounded-full"
            src={
                activity.displayInfo?.avatarUrl ??
                (activity.owner ? getStampAvatarByProfileId(Source.Wallet, activity.owner) : '')
            }
            size={40}
        />
    );
    return (
        <div className="flex flex-col">
            <div className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-line bg-primaryBottom px-4">
                <div className="flex min-w-0 items-center gap-7">
                    <Comeback className="cursor-pointer text-lightMain" />
                    <span className="min-w-0 truncate text-xl font-bold text-lightMain">
                        <Trans>Transaction</Trans>
                    </span>
                </div>
                <WalletBaseMoreAction
                    icon={<MoreIcon width={24} height={24} className="text-main" />}
                    address={activity.owner as Address}
                    ens={ensHandle}
                />
            </div>
            <div className="flex items-center justify-between px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                    {profileUrl ? <Link href={profileUrl}>{avatar}</Link> : avatar}
                    <div className="flex min-w-0 items-center gap-1">
                        <div className="flex min-w-0 items-center gap-x-1 text-medium">
                            <Link href={profileUrl} className="min-w-0 truncate font-bold text-lightMain">
                                {ensHandle ? <EnsName className="min-w-0 truncate" ens={ensHandle} /> : addressName}
                            </Link>
                        </div>
                        <div className="flex items-center gap-x-1 text-sm text-second">
                            {ensHandle ? (
                                <Link href={profileUrl} className="text-second">
                                    {addressName}
                                </Link>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>

            <div className="pb-3 pl-[68px] pr-4 pt-1">
                <SwapActivityHeader activity={activity} presentation={presentation} className="mb-4" />

                <div className="flex flex-col gap-4">
                    <SwapDetailTokenCard
                        token={activity.from_token}
                        chainId={activity.chain_id}
                        owner={activity.owner}
                        traderName={ensHandle}
                        direction="pay"
                    />
                    <SwapDetailTokenCard
                        token={activity.to_token}
                        chainId={activity.to_chain_id ?? activity.chain_id}
                        owner={activity.owner}
                        traderName={ensHandle}
                        direction="receive"
                    />

                    {!isFailed ? (
                        <NoSSR>
                            <SwapActions activity={activity} isIntent={isIntentActivity} />
                        </NoSSR>
                    ) : null}
                </div>

                <div className="mt-4 space-y-2">
                    {activity.router_address ? (
                        <div className="flex items-center justify-between text-sm">
                            <span className="text-second">
                                <Trans>Contract</Trans>
                            </span>
                            <div className="flex items-center gap-1">
                                <AddressLink chainId={activity.chain_id} address={activity.router_address} />
                                {activity.dex_logo ? (
                                    <Image
                                        src={activity.dex_logo}
                                        alt={getSafeSwapDisplayLabel(activity.dex_name) ?? ''}
                                        className="size-4 rounded-full"
                                        width={16}
                                        height={16}
                                    />
                                ) : null}
                            </div>
                        </div>
                    ) : null}
                    {explorerLink ? (
                        <div className="flex min-w-0 items-center justify-between gap-2 text-sm text-highlight">
                            <span className="shrink-0 text-second">
                                <Trans>Transaction Hash</Trans>
                            </span>

                            <TxLink chainId={activity.chain_id} hash={activity.hash}>
                                <ExportIcon className="size-4" />
                            </TxLink>
                        </div>
                    ) : null}
                    {!isFailed ? (
                        <div className="flex min-w-0 items-center justify-between gap-2 text-sm">
                            <span className="shrink-0 text-second">
                                <Trans>Block</Trans>
                            </span>
                            <span className="truncate text-lightMain">{activity.block_number}</span>
                        </div>
                    ) : null}
                    <div className="flex min-w-0 items-center justify-between gap-2 text-sm">
                        <span className="shrink-0 text-second">
                            <Trans>Status</Trans>
                        </span>
                        <span
                            className={classNames('flex items-center gap-2', {
                                'text-success': txStatus === 'success',
                                'text-warn': txStatus === 'pending',
                                'text-danger': txStatus === 'fail',
                            })}
                        >
                            <div
                                className={classNames('size-2 rounded-full', {
                                    'bg-success': txStatus === 'success',
                                    'bg-warn': txStatus === 'pending',
                                    'bg-danger': txStatus === 'fail',
                                })}
                            />
                            <Select
                                value={txStatus}
                                _success="Success"
                                _fail="Failed"
                                _pending="Pending"
                                other="Failed"
                            />
                        </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-second">
                            <Trans>Network</Trans>
                        </span>
                        <div className="flex items-center gap-1">
                            <span className="text-lightMain">{isSolana ? 'Solana' : chain?.name}</span>
                            <ChainIcon chainId={activity.chain_id} size={15} />
                        </div>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-second">
                            <Trans>Time</Trans>
                        </span>
                        <div className="flex items-center gap-1">
                            <span className="text-lightMain" suppressHydrationWarning>
                                {dayjs(Number(activity.timestamp) * 1000).format('MMM DD, YYYY [at] hh:mm A')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
});

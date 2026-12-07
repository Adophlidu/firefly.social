'use client';

import EvmIcon from '@dimensiondev/assets/evm.svg';
import FireflyLogo from '@dimensiondev/assets/firefly.round.svg';
import SolanaIcon from '@dimensiondev/assets/solana.svg';
import { EMPTY_LIST } from '@dimensiondev/constants';
import { NetworkType, Source } from '@dimensiondev/enums';
import type { FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { formatPrice } from '@dimensiondev/utils/formatPrice';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { MenuButton, MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { useQueries } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { useState } from 'react';

import { Link } from '#/components/Link.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByFireflyProfile } from '#/helpers/getStampAvatarByProfileId.js';
import { isMPCWallet, isPrivyMPCWallet } from '#/helpers/isMPCWallet.js';
import { getWalletPortfolioTotalValue } from '#/providers/firefly/endpoint/getWalletPortfolioTotalValue.js';
import { getUserSolanaTotalValue } from '#/providers/okx/getUserSolanaTotalValue.js';

interface Props {
    profiles?: FireflyProfile[];
    hasFireflyAccount?: boolean;
}

export function WalletMixInfo({ profiles = EMPTY_LIST, hasFireflyAccount = false }: Props) {
    const [isExpanded, setIsExpanded] = useState(false);

    const walletProfiles = profiles
        .filter((profile) => profile.identity.source === Source.Wallet)
        .map((x) => ({ ...x, type: getAddressType(x.identity.id) }));

    const shouldCollapse = hasFireflyAccount && !isExpanded;
    const defaultWalletProfiles = shouldCollapse
        ? walletProfiles.filter((profile) => {
              const origin = profile.__origin__ as WalletProfile;
              return profile.isDefault || (origin && isPrivyMPCWallet(origin));
          })
        : walletProfiles.slice(0, 2);
    const remaining = shouldCollapse
        ? walletProfiles.filter((profile) => {
              const origin = profile.__origin__ as WalletProfile;
              return !profile.isDefault && !(origin && isPrivyMPCWallet(origin));
          })
        : walletProfiles.slice(defaultWalletProfiles.length);

    const { data: totalBalance, isLoading } = useQueries({
        queries: walletProfiles.map((profile) => {
            const address = profile.identity.id;
            const networkType = getAddressType(address)!;
            return {
                queryKey: ['wallet', 'portfolio-total', networkType, address.toLowerCase()],
                staleTime: STALE_TIMES.MINUTE_5,
                async queryFn() {
                    if (!networkType) return null;

                    switch (networkType) {
                        case NetworkType.Ethereum:
                            return getWalletPortfolioTotalValue(address);
                        case NetworkType.Solana:
                            return getUserSolanaTotalValue(address);
                        default:
                            safeUnreachable(networkType);
                            return null;
                    }
                },
            };
        }),
        combine(results) {
            return {
                data: results
                    .reduce((acc, result) => (result.data ? acc.plus(result.data) : acc), BigNumber(0))
                    .toString(),
                isLoading: results.some((result) => result.isLoading),
            };
        },
    });

    return (
        <div className="flex w-full flex-col p-4">
            <div className="flex w-full flex-col justify-between md:flex-row-reverse">
                <div className="mb-2 flex flex-row space-x-1 text-xs">
                    {defaultWalletProfiles.map((profile) => {
                        const origin = profile.__origin__ as WalletProfile;
                        const isMPC = origin && isMPCWallet(origin);
                        return (
                            <Tooltip
                                key={profile.identity.id}
                                placement="top"
                                content={
                                    <span className="block text-center">
                                        {isMPC ? <Trans>Firefly wallet</Trans> : <Trans>Connected wallet</Trans>}
                                        <br />
                                        <span className="break-all font-mono">{profile.identity.id}</span>
                                    </span>
                                }
                            >
                                <Link
                                    href={getProfileUrl({ source: Source.Wallet, profileId: profile.identity.id })}
                                    className="flex h-6 flex-row items-center space-x-1 rounded bg-primaryBottom px-2"
                                >
                                    {isMPC ? (
                                        <FireflyLogo width={16} height={16} />
                                    ) : profile.type === NetworkType.Ethereum ? (
                                        <EvmIcon />
                                    ) : profile.type === NetworkType.Solana ? (
                                        <SolanaIcon />
                                    ) : null}
                                    <span>{formatAddress(profile.identity.id, 4)}</span>
                                </Link>
                            </Tooltip>
                        );
                    })}
                    {shouldCollapse && remaining.length > 0 ? (
                        <button
                            type="button"
                            onClick={() => setIsExpanded(true)}
                            className="flex h-6 flex-row items-center rounded bg-primaryBottom px-2 hover:opacity-80"
                        >
                            <Trans>View all</Trans>
                        </button>
                    ) : remaining.length > 0 ? (
                        <MoreActionMenu
                            loginRequired={false}
                            menuButton={
                                <MenuButton className="flex h-6 flex-row items-center rounded bg-primaryBottom px-2">
                                    {remaining.length}+
                                </MenuButton>
                            }
                        >
                            <MenuGroup dense className="max-h-[400px] overflow-y-auto">
                                {remaining.map((profile) => {
                                    const address = formatAddress(profile.identity.id, 4);
                                    return (
                                        <MenuItem key={profile.identity.id}>
                                            <Link
                                                href={getProfileUrl({
                                                    source: Source.Wallet,
                                                    profileId: profile.identity.id,
                                                })}
                                                className="block data-[focus]:bg-bg"
                                            >
                                                <MenuListItem
                                                    icon={
                                                        <Avatar
                                                            size={16}
                                                            className="shrink-0"
                                                            alt={profile.identity.id}
                                                            src={getStampAvatarByFireflyProfile(profile)}
                                                        />
                                                    }
                                                    title={profile.displayName}
                                                    // displayName falls back to the formatted address, so skip the duplicate line.
                                                    description={address !== profile.displayName ? address : undefined}
                                                />
                                            </Link>
                                        </MenuItem>
                                    );
                                })}
                            </MenuGroup>
                        </MoreActionMenu>
                    ) : null}
                </div>
                <div className="mb-2.5 flex w-full flex-row justify-between">
                    <div className="text-medium font-bold uppercase leading-6 text-second">
                        <Trans>Net Worth</Trans>
                    </div>
                </div>
            </div>
            <div
                className={cn('h-6 text-2xl font-bold', {
                    'w-[120px] animate-pulse rounded bg-skeleton motion-reduce:animate-none': isLoading,
                })}
            >
                {isLoading ? null : `$ ${formatPrice(totalBalance ?? 0)}`}
            </div>
        </div>
    );
}

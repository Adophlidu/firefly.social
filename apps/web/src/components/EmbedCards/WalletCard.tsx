'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { SORTED_SOCIAL_SOURCES } from '@dimensiondev/constants/computed';
import type { ProfilePageSource } from '@dimensiondev/enums';
import { NetworkType, Source } from '@dimensiondev/enums';
import type { FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { CopyTextButton } from '@dimensiondev/ui/CopyTextButton';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { solana } from '@dimensiondev/web3/chains/sol';
import { getEnsNameFromWalletProfile } from '@dimensiondev/web3/resolvers/getEnsNameFromWalletProfile';
import { SolanaExplorerResolver } from '@dimensiondev/web3/resolvers/solana';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo } from 'react';
import { mainnet } from 'viem/chains';

import { SecurityBadge } from '#/components/EmbedCards/TokenSecurityBadge.js';
import type { AddressCardProps } from '#/components/EmbedCards/types.js';
import { Image } from '#/components/Image.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { AddressLink } from '#/components/Tips/AddressLink.js';
import { Tips } from '#/components/Tips/index.js';
import { Link } from '#/esm/Link.js';
import { getFireflyProfileHandle } from '#/helpers/getFireflyProfileHandle.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { resolveNetworkIcon } from '#/helpers/resolveNetworkIcon.js';
import { useFireflyIdentity } from '#/hooks/useFireflyIdentity.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { useWalletRelatedProfiles } from '#/hooks/useWalletRelatedProfiles.js';
import { useWalletSecurity } from '#/hooks/useWalletRisk.js';
import { BlockScanExplorerResolver } from '#/providers/ethereum/ExplorerResolver.js';

function resolveProfileUrlBySource(source: ProfilePageSource, profiles: FireflyProfile[]) {
    const currentSourceProfiles = profiles.filter((profile) => profile.identity.source === source);
    const profile = currentSourceProfiles.find((profile) => profile.isDefault) || currentSourceProfiles[0];
    if (!profile?.identity.id) return null;
    return getProfileUrl({
        source,
        profileId: profile.identity.id,
        handle: getFireflyProfileHandle(profile),
    });
}

export const WalletCard = memo<AddressCardProps>(function WalletCard({ address, domain, children, ...rest }) {
    const isDarkMode = useIsDarkMode();
    const identity = useFireflyIdentity(Source.Wallet, address);
    const networkType = getAddressType(address);

    const { data: profiles = EMPTY_LIST } = useWalletRelatedProfiles(address);

    const { data: walletSecurity, isPending: isLoadingSecurity } = useWalletSecurity(address);
    const addressLink = useMemo(() => {
        if (!networkType) return null;

        switch (networkType) {
            case NetworkType.Ethereum:
                return BlockScanExplorerResolver.addressLink(mainnet.id, address);
            case NetworkType.Solana:
                return SolanaExplorerResolver.addressLink(solana.id, address);
            default:
                safeUnreachable(networkType);
                return null;
        }
    }, [address, networkType]);

    const walletProfile = profiles.find(
        (x) => x.identity.source === Source.Wallet && isSameAddress(x.identity.id, address),
    )?.__origin__ as WalletProfile | undefined;

    if (!walletProfile) return null;

    // A wallet GoPlus flags (e.g. a drainer) must not be offered as a tip target; wait for the check so Tips doesn't flash.
    const isFlagged = !!walletSecurity?.risk_item_quantity || !!walletSecurity?.warn_item_quantity;
    const showTips = networkType === NetworkType.Ethereum && !isLoadingSecurity && !isFlagged;
    const networkIcon = networkType ? resolveNetworkIcon(networkType, isDarkMode) : null;
    const profileUrl = getProfileUrl({ source: Source.Wallet, profileId: address });

    return (
        <>
            <div
                {...rest}
                className={cn(
                    'flex min-h-[76px] cursor-default items-center gap-3 rounded-2xl border border-line bg-lightBg p-3',
                    rest.className,
                )}
                onClick={(e) => {
                    e.stopPropagation();
                }}
            >
                <Link className="shrink-0 rounded-full ring-2 ring-primaryBottom" href={profileUrl}>
                    <Avatar
                        className="size-12 overflow-hidden rounded-full bg-bg"
                        loading="lazy"
                        src={getStampAvatarByProfileId(Source.Wallet, walletProfile.primary_ens || address, 100)}
                        alt=""
                        size={48}
                    />
                </Link>
                <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex items-center gap-1">
                        {networkIcon && networkType ? (
                            <Image
                                className="shrink-0 overflow-hidden"
                                src={networkIcon}
                                alt={networkType}
                                width={18}
                                height={18}
                            />
                        ) : null}
                        <Link
                            href={profileUrl}
                            className="min-w-0 truncate text-lg font-bold leading-6 text-main hover:underline"
                        >
                            {getEnsNameFromWalletProfile(walletProfile) || <Trans>Wallet</Trans>}
                        </Link>
                        {walletSecurity ? <SecurityBadge security={walletSecurity} /> : null}
                    </div>
                    <div className="flex items-center gap-2 whitespace-nowrap text-secondary">
                        <Link
                            href={profileUrl}
                            className="min-w-0 truncate font-inter text-sm font-bold leading-[14px] text-secondary hover:underline"
                        >
                            {formatAddress(address, 4)}
                        </Link>
                        <CopyTextButton text={address} />
                        <AddressLink
                            address={address}
                            networkType={networkType ?? NetworkType.Ethereum}
                            size={16}
                            className="-my-1.5 inline-flex size-7 shrink-0 items-center justify-center rounded-md align-middle transition-colors hover:bg-lightBg active:bg-lightBg"
                        />
                    </div>
                </div>
                <div className="ml-auto flex shrink-0 flex-col items-end gap-1">
                    <div className="flex gap-2">
                        {SORTED_SOCIAL_SOURCES.map((source) => {
                            const url = resolveProfileUrlBySource(source, profiles);
                            if (!url) return null;
                            return (
                                <Link
                                    className="inline-flex items-center"
                                    key={source}
                                    href={url}
                                    rel="noreferrer noopener"
                                >
                                    <SocialSourceIcon key={source} source={source} size={24} />
                                </Link>
                            );
                        })}
                        {showTips ? <Tips identity={identity} pureWallet isAuthRequired={false} /> : null}
                    </div>
                </div>
            </div>
        </>
    );
});

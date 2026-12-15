'use client';

import BaseIcon from '@dimensiondev/assets/base.svg';
import EnsIcon from '@dimensiondev/assets/ens.svg';
import EvmIcon from '@dimensiondev/assets/evm.svg';
import SnsIcon from '@dimensiondev/assets/sns.svg';
import SolanaIcon from '@dimensiondev/assets/solana.svg';
import { NetworkType, RelatedWalletSource } from '@dimensiondev/enums';
import type { VerifiedSource, WalletProfile } from '@dimensiondev/types/firefly';
import { RelatedSourceIcon } from '@dimensiondev/ui/RelatedSourceIcon';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { getAddressType } from '@dimensiondev/web3/utils/getAddressType';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';
import { memo, type ReactNode, useMemo } from 'react';

import { ProfileBadges } from '#/components/ProfileBadges/index.js';
import { ProfileBadgeSurface } from '#/components/ProfileBadges/types.js';
import { STALE_TIMES } from '#/constants/query.js';
import { fireflyWalletProvider } from '#/providers/firefly/Wallet.js';

interface WalletProfileTagsProps {
    profile: WalletProfile;
}

/**
 * Box size per glyph so every tag renders ~12px of ink: the SVGs pad differently
 * (Base fills its box, X/Lens/Farcaster ~85%, EVM/ENS ~75%, Solana/SNS ~60%).
 */
const TAG_ICON_SIZE = {
    base: 12,
    relatedSource: 14,
    evm: 16,
    ens: 16,
    solana: 20,
    sns: 20,
} as const;

/** The verified sources RelatedSourceIcon has a glyph for; the rest render nothing. */
const ICON_SOURCES = [RelatedWalletSource.lens, RelatedWalletSource.farcaster, RelatedWalletSource.twitter];

/** A fixed 16px slot keeps the spacing even whatever box size the glyph needs. */
function TagIconSlot({ children }: { children: ReactNode }) {
    return <span className="flex size-4 shrink-0 items-center justify-center">{children}</span>;
}

function resolveVerifiedText({ source, provider }: VerifiedSource) {
    switch (source) {
        case RelatedWalletSource.farcaster:
            return <Trans>Verified by Farcaster</Trans>;
        case RelatedWalletSource.lens:
            return <Trans>Verified by Lens</Trans>;
        case RelatedWalletSource.firefly:
        case RelatedWalletSource.twitter:
            return <Trans>Verified by Firefly</Trans>;
        case RelatedWalletSource.cyber:
        case RelatedWalletSource.hand_writing:
        case RelatedWalletSource.pfp:
        case RelatedWalletSource.rss3:
        case RelatedWalletSource.twitter_hexagon:
        case RelatedWalletSource.uniswap:
        case RelatedWalletSource.ethLeaderboard:
        case RelatedWalletSource.other:
        case RelatedWalletSource.particle:
            return <Trans>Verified by {provider}</Trans>;
        default:
            safeUnreachable(source);
            return <Trans>Verified by {provider}</Trans>;
    }
}

export const WalletProfileTags = memo<WalletProfileTagsProps>(function WalletProfileTags({ profile }) {
    const networkType = getAddressType(profile.address, false);
    const { data: walletRelation, isLoading } = useQuery({
        queryKey: ['wallet-relation', profile.address.toLowerCase()],
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: () => fireflyWalletProvider.getWalletRelation(profile.address),
    });

    const allEnsList = useMemo<
        Array<{
            id: string;
            Icon: typeof EnsIcon;
            size: number;
            ensList: string[];
            className?: string;
        }>
    >(() => {
        if (networkType === NetworkType.Ethereum) {
            return compact([
                profile.ens?.length
                    ? {
                          id: 'ens',
                          Icon: EnsIcon,
                          size: TAG_ICON_SIZE.ens,
                          className: 'grayscale',
                          ensList: profile.ens,
                      }
                    : null,
                profile.baseEth?.length
                    ? {
                          id: 'baseEth',
                          Icon: BaseIcon,
                          size: TAG_ICON_SIZE.base,
                          className: 'text-[#767676]',
                          ensList: profile.baseEth.map((baseEns) => baseEns.handle),
                      }
                    : null,
            ]);
        }
        if (networkType === NetworkType.Solana) {
            const allList = [
                ...(profile.sns?.length ? profile.sns : []),
                ...(profile.seekerId?.length ? profile.seekerId : []),
            ];
            if (!allList.length) return [];

            return [
                {
                    id: 'solana',
                    Icon: SnsIcon,
                    size: TAG_ICON_SIZE.sns,
                    ensList: allList.map((x) => x.handle),
                },
            ];
        }

        return [];
    }, [networkType, profile.ens, profile.baseEth, profile.sns, profile.seekerId]);

    if (isLoading) {
        return <Skeleton className="ml-1 mr-auto h-6 w-[120px]" />;
    }

    // An empty slot would still take 16px, so only sources with a glyph get one.
    const verifiedSources = walletRelation?.verifiedSources?.filter((x) => ICON_SOURCES.includes(x.source)) ?? [];
    const dynamicTagsCount = verifiedSources.length + allEnsList.length;

    return (
        <div
            className={cn('ml-1 mr-auto flex h-6 flex-row items-center', dynamicTagsCount >= 4 ? 'gap-0.5' : 'gap-1.5')}
        >
            <ProfileBadges
                surface={ProfileBadgeSurface.ProfilePage}
                target={{ type: 'wallet', address: profile.address }}
            />
            {networkType === NetworkType.Ethereum ? (
                <TagIconSlot>
                    <EvmIcon width={TAG_ICON_SIZE.evm} height={TAG_ICON_SIZE.evm} className="shrink-0" />
                </TagIconSlot>
            ) : null}
            {networkType === NetworkType.Solana ? (
                <TagIconSlot>
                    <SolanaIcon width={TAG_ICON_SIZE.solana} height={TAG_ICON_SIZE.solana} className="shrink-0" />
                </TagIconSlot>
            ) : null}
            {verifiedSources.map((x) => (
                <Tooltip key={x.source} content={resolveVerifiedText(x)} placement="bottom">
                    <span>
                        <TagIconSlot>
                            <RelatedSourceIcon
                                className="shrink-0 cursor-pointer"
                                source={x.source}
                                size={TAG_ICON_SIZE.relatedSource}
                            />
                        </TagIconSlot>
                    </span>
                </Tooltip>
            ))}
            {allEnsList.map(({ Icon, ensList, id, className, size }) => (
                // Same shared Tooltip as the verified-source icons beside it, clamped past 10 lines.
                <Tooltip key={id} placement="bottom" content={ensList.join(', ')} maxLines={10}>
                    <span>
                        <TagIconSlot>
                            <Icon width={size} height={size} className={cn('shrink-0 cursor-pointer', className)} />
                        </TagIconSlot>
                    </span>
                </Tooltip>
            ))}
        </div>
    );
});

import FireflyLogo from '@dimensiondev/assets/firefly.round.svg';
import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import type { FireflyIdentity, FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { Badge } from '@dimensiondev/ui/Badge';
import { cn } from '@dimensiondev/utils/cn';
import { MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { Link } from '#/components/Link.js';
import { SourceIcon } from '#/components/Profile/ProfileSourceTabs/SourceIcon.js';
import { usePathname } from '#/esm/navigation.js';
import { getFireflyProfileHandle } from '#/helpers/getFireflyProfileHandle.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByFireflyProfile } from '#/helpers/getStampAvatarByProfileId.js';
import { isMPCWallet } from '#/helpers/isMPCWallet.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { useWalletRisk } from '#/hooks/useWalletRisk.js';
import { captureProfileAccountClickSimple } from '#/providers/telemetry/captureProfileAccountEvent.js';
import { captureProfileChangeAccountClick } from '#/providers/telemetry/captureProfileActionEvent.js';

function ProfileMenuLink({
    href,
    source,
    profile,
    icon,
    isPrimary = false,
    children,
}: {
    href: string;
    source: ProfilePageSource;
    profile: FireflyProfile;
    icon: ReactNode;
    isPrimary?: boolean;
    children: ReactNode;
}) {
    const pathname = usePathname();
    const isCurrentPage = pathname === href;
    return (
        <MenuItem>
            <Link
                href={href}
                onClick={() => {
                    captureProfileChangeAccountClick(source, profile.identity.id);
                    captureProfileAccountClickSimple(source, profile.identity.id, profile.displayName || '');
                }}
                className={cn('flex h-8 min-w-[180px] max-w-[280px] items-center space-x-2 px-3 py-1 hover:bg-bg', {
                    'pointer-events-none': isCurrentPage,
                })}
            >
                {icon}
                <span className="min-w-0 truncate font-bold leading-[22px] text-main">{children}</span>
                {isPrimary ? (
                    <Badge tone="highlight">
                        <Trans>Primary</Trans>
                    </Badge>
                ) : null}
                {isCurrentPage ? (
                    <CheckCircleIcon variant="filled" width={20} height={20} className="!ml-auto shrink-0 text-main" />
                ) : null}
            </Link>
        </MenuItem>
    );
}

export function TopProfileMenuItem({ profile, identity }: { profile: FireflyProfile; identity: FireflyIdentity }) {
    const source = profile.identity.source as ProfilePageSource;
    const { isHacked, isRisky } = useWalletRisk(
        source === Source.Wallet ? (profile.__origin__ as WalletProfile) : null,
    );

    if (!isProfilePageSource(source)) return null;
    const isWalletProfile = source === Source.Wallet;
    const origin = isWalletProfile ? (profile.__origin__ as WalletProfile) : null;
    const isMPC = !!origin && isMPCWallet(origin);
    const isCurrentSource =
        identity.source === source || (source === Source.Wallet && identity.source === Source.WalletMix);
    const isWalletMix = envs.external.NEXT_PUBLIC_WALLET_MIX === STATUS.Enabled && isWalletProfile;

    const href = isWalletMix
        ? getProfileUrl({ source: Source.WalletMix, profileId: profile.identity.id })
        : getProfileUrl({ source, profileId: profile.identity.id, handle: getFireflyProfileHandle(profile) });

    return (
        <ProfileMenuLink
            href={href}
            source={source}
            profile={profile}
            isPrimary={!isWalletMix && profile.isDefault}
            icon={
                isWalletProfile && (isWalletMix || (!isHacked && !isRisky)) ? (
                    <Badge
                        tone="highlight"
                        variant="solid"
                        className={cn('size-[18px] justify-center gap-0 rounded p-0', {
                            'outline outline-[0.5px] outline-current': isCurrentSource,
                        })}
                    >
                        <SourceIcon source={source} size={14} isMPC={isMPC} />
                    </Badge>
                ) : (
                    <span
                        className={cn('inline-flex size-[18px] shrink-0 items-center justify-center rounded', {
                            'bg-farcasterPrimary text-white': source === Source.Farcaster,
                            'bg-lensPrimary text-lensText': source === Source.Lens,
                            'bg-mainLight text-white': source === Source.Twitter,
                            'bg-bskyPrimary text-white': source === Source.Bsky,
                            'outline outline-[0.5px] outline-current': isCurrentSource,
                        })}
                    >
                        <SourceIcon source={source} size={14} isMPC={isMPC} />
                    </span>
                )
            }
        >
            {isWalletMix ? <Trans>Wallets</Trans> : `${isWalletProfile ? '' : '@'}${profile.displayName}`}
        </ProfileMenuLink>
    );
}

export function ProfileMenuItem({ profile }: { profile: FireflyProfile }) {
    const source = profile.identity.source;
    const origin = source === Source.Wallet ? (profile.__origin__ as WalletProfile) : null;
    const { isHacked, isRisky } = useWalletRisk(origin);
    if (!isProfilePageSource(source)) return null;
    const isMPC = !!origin && isMPCWallet(origin);
    return (
        <ProfileMenuLink
            href={getProfileUrl({ source, profileId: profile.identity.id, handle: getFireflyProfileHandle(profile) })}
            source={source}
            profile={profile}
            isPrimary={profile.isDefault}
            icon={
                isHacked || isRisky ? (
                    <SourceIcon source={Source.Wallet} size={18} danger />
                ) : isMPC ? (
                    <FireflyLogo width={18} height={18} className="shrink-0" />
                ) : (
                    <Avatar size={18} alt={profile.identity.id} src={getStampAvatarByFireflyProfile(profile)} />
                )
            }
        >
            {`${source === Source.Wallet ? '' : '@'}${profile.displayName}`}
        </ProfileMenuLink>
    );
}

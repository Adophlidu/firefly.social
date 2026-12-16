'use client';

import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import { type SocialSource, Source } from '@dimensiondev/enums';
import type { WalletProfiles } from '@dimensiondev/types/firefly';
import { HoverCardHeader, HoverCardShell } from '@dimensiondev/ui/hover-card/HoverCardParts';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { compact } from 'lodash-es';
import { memo, type ReactNode } from 'react';

import { fireflyProfileTokenTotalQueryOptions } from '#/components/FireflyProfile/hooks/useFireflyPortfolioValues.js';
import { PortfolioValue } from '#/components/FireflyProfile/PortfolioValue.js';
import { Link } from '#/components/Link.js';
import { useHyperliquidProfileAccount } from '#/components/Perps/useHyperliquidProfileAccount.js';
import { ProfileBadges } from '#/components/ProfileBadges/index.js';
import { ProfileBadgePlacement, ProfileBadgeSurface } from '#/components/ProfileBadges/types.js';
import { SocialSourceIcon } from '#/components/SocialSourceIcon.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { getFireflyAccountWallets } from '#/helpers/getFireflyAccountWallets.js';
import { getFireflyProfileUrl } from '#/helpers/getFireflyProfileUrl.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import { getStampAvatarByProfileId } from '#/helpers/getStampAvatarByProfileId.js';
import { isFireflyLensProfile } from '#/helpers/isFireflyLensProfile.js';
import type { FireflyAccountOfLensProfile } from '#/hooks/useFireflyAccountOfLensProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const LINKED_SOURCES: SocialSource[] = [Source.Twitter, Source.Farcaster, Source.Bsky, Source.Lens];
const MAX_LINKED = 3;
/** From here an exact amount no longer fits a stat box, so it switches to `$1.23M`. */
const COMPACT_FROM = 1_000_000;

/** A non-negative USD amount: exact with cents below a million, compact above. */
const UsdAmount = memo(function UsdAmount({ value, className }: { value: BigNumber; className?: string }) {
    if (value.gte(COMPACT_FROM)) {
        return <span className={cn('font-mono font-medium', className)}>{formatMarketCap(value, 2, '$')}</span>;
    }
    return <PortfolioValue value={value.toString()} className={className} centsClassName="text-inherit" />;
});

const Stat = memo(function Stat({ label, children }: { label: ReactNode; children: ReactNode }) {
    return (
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-xl bg-lightBg px-3 py-2">
            <span className="text-xs leading-4 text-secondary">{label}</span>
            <span className="block truncate text-sm font-bold leading-5">{children}</span>
        </div>
    );
});

/** Holdings (tokens + perps account) and open perps PnL of the account's Firefly wallets. */
const FireflyAccountStats = memo(function FireflyAccountStats({ relatedProfile }: { relatedProfile: WalletProfiles }) {
    const { evmAddress, solanaAddress } = getFireflyAccountWallets(relatedProfile);
    const tokens = useQuery(fireflyProfileTokenTotalQueryOptions(compact([evmAddress, solanaAddress])));
    const perps = useHyperliquidProfileAccount(evmAddress ?? '');

    if (!evmAddress && !solanaAddress) return null;
    if (tokens.isLoading || perps.isLoading) return <Skeleton className="h-[52px] w-full rounded-xl" />;

    const assets = BigNumber(tokens.data ?? 0).plus(perps.accountValue ?? 0);
    const pnl = perps.unrealizedPnl;
    return (
        <div className="flex gap-2">
            <Stat label={<Trans>Assets</Trans>}>
                <UsdAmount value={assets} className="text-main" />
            </Stat>
            {perps.hasActivity ? (
                <Stat label={<Trans>Unrealized PnL</Trans>}>
                    <span className={cn('font-mono', pnl.isNegative() ? 'text-danger' : 'text-success')}>
                        {pnl.isNegative() ? '-' : '+'}
                        <UsdAmount value={pnl.abs()} className="text-inherit" />
                    </span>
                </Stat>
            ) : null}
        </div>
    );
});

/** The X / Farcaster / Bluesky / Lens accounts linked to the Firefly account. */
const LinkedAccounts = memo(function LinkedAccounts({ relatedProfile }: { relatedProfile: WalletProfiles }) {
    const accounts = formatFireflyProfilesFromWalletProfiles(relatedProfile)
        .filter((x) => (LINKED_SOURCES as Source[]).includes(x.identity.source))
        .filter((x) => !isFireflyLensProfile({ source: x.identity.source, handle: x.handle }))
        .slice(0, MAX_LINKED);
    if (!accounts.length) return null;

    return (
        <div className="flex min-w-0 flex-wrap gap-2">
            {accounts.map((x) => (
                <Link
                    key={`${x.identity.source}:${x.identity.id}`}
                    href={getProfileUrl({
                        source: x.identity.source as SocialSource,
                        handle: x.handle,
                        profileId: x.identity.id,
                    })}
                    className="flex min-w-0 max-w-full items-center gap-1 rounded-full border border-secondaryLine px-2 py-1 text-xs leading-4 text-main hover:bg-lightBg"
                >
                    <SocialSourceIcon source={x.identity.source as SocialSource} size={14} className="shrink-0" />
                    <span className="truncate">{x.displayName}</span>
                </Link>
            ))}
        </div>
    );
});

interface FireflyAccountHoverCardProps {
    /** The Firefly-created Lens account the card was opened from. */
    profile: Profile;
    firefly: FireflyAccountOfLensProfile;
    action: ReactNode;
    isDark: boolean;
}

/**
 * Hover card for a Firefly-created Lens account: it stands for the Firefly profile, so it shows that
 * profile (UID, holdings, linked accounts) instead of the Lens account's empty follow graph and bio.
 * Until the Firefly account is confirmed it falls back to the Lens name, avatar and link.
 */
export const FireflyAccountHoverCard = memo(function FireflyAccountHoverCard({
    profile,
    firefly,
    action,
    isDark,
}: FireflyAccountHoverCardProps) {
    const { uid, account, relatedProfile } = firefly;
    const href = uid ? getFireflyProfileUrl(uid) : getProfileUrl(profile);

    return (
        <HoverCardShell>
            <HoverCardHeader
                href={href}
                LinkComponent={Link}
                source={Source.Lens}
                title={account?.displayName || profile.displayName}
                imageUrl={
                    account?.avatar || profile.pfp || getStampAvatarByProfileId(profile.source, profile.profileId)
                }
                subtitle={uid ? <Trans>UID: {uid}</Trans> : `@${profile.handle}`}
                badges={
                    <ProfileBadges
                        surface={ProfileBadgeSurface.HoverCard}
                        target={{ type: 'profile', profile }}
                        className="shrink-0"
                    />
                }
                avatarOverlay={
                    <ProfileBadges
                        surface={ProfileBadgeSurface.HoverCard}
                        placement={ProfileBadgePlacement.Avatar}
                        target={uid ? { type: 'firefly', uid } : { type: 'profile', profile }}
                    />
                }
                sourceIcon={<FireflyMonochromeIcon width={16} height={16} className="shrink-0 text-main" />}
                isDark={isDark}
            />
            {relatedProfile ? <FireflyAccountStats relatedProfile={relatedProfile} /> : null}
            {relatedProfile ? <LinkedAccounts relatedProfile={relatedProfile} /> : null}
            {action}
        </HoverCardShell>
    );
});

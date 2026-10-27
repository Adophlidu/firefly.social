'use client';

import FarcasterOgBadgeIcon from '@dimensiondev/assets/farcaster-og/farcaster.svg';
import LensOgBadgeIcon from '@dimensiondev/assets/farcaster-og/lens.svg';
import MixedOgBadgeIcon from '@dimensiondev/assets/farcaster-og/mixed.svg';
import { Source } from '@dimensiondev/enums';
import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { Trans } from '@lingui/react/macro';
import { type FunctionComponent, memo, type ReactNode, type SVGAttributes } from 'react';

import { FarcasterOgBadgeKind, fetchFarcasterOgBadge } from '#/batches/fetchFarcasterOgBadge.js';
import { type ProfileBadgeDefinition, ProfileBadgeSurface } from '#/components/ProfileBadges/types.js';
import { resolveFireflyProfileId } from '#/helpers/resolveFireflyProfileId.js';
import { stopPropagation } from '#/helpers/stopEvent.js';
import { useIsMyRelatedProfile } from '#/hooks/useIsMyRelatedProfile.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

// Backend rule: a uint64 FID, at most 20 digits and not zero.
const FARCASTER_FID_RE = /^(?=\d*[1-9])\d{1,20}$/;

const GM_LENS_URL = 'https://gm.lens.xyz/';

const iconByKind: Record<FarcasterOgBadgeKind, FunctionComponent<SVGAttributes<SVGElement>>> = {
    [FarcasterOgBadgeKind.Lens]: LensOgBadgeIcon,
    [FarcasterOgBadgeKind.Farcaster]: FarcasterOgBadgeIcon,
    [FarcasterOgBadgeKind.Mixed]: MixedOgBadgeIcon,
};

// The tooltip renders through a portal, so the click is stopped before it reaches a clickable post.
function GmLensLink({ children }: { children?: ReactNode }) {
    return (
        <a href={GM_LENS_URL} target="_blank" rel="noopener noreferrer" className="underline" onClick={stopPropagation}>
            {children}
        </a>
    );
}

function UpgradeTip({ from, children }: { from: FarcasterOgBadgeKind; children: ReactNode }) {
    const FromIcon = iconByKind[from];
    return (
        <div className="flex w-[255px] flex-col gap-2.5 whitespace-normal py-1.5">
            <div className="flex items-center justify-center gap-[30px]">
                <FromIcon width={50} height={47} />
                <ArrowRightIcon className="size-6 shrink-0" />
                <MixedOgBadgeIcon width={50} height={47} />
            </div>
            <p className="text-sm leading-[18px]">{children}</p>
        </div>
    );
}

/**
 * The owner of a Lens-only or Farcaster-only badge is shown how to upgrade it; everyone else, and
 * the owner of the mixed badge, sees what the badge is awarded for.
 */
export function FarcasterOgTip({ kind, isMine }: { kind: FarcasterOgBadgeKind; isMine: boolean }) {
    // Each upgrade tip points the owner at the account they have not bound yet.
    if (isMine && kind === FarcasterOgBadgeKind.Lens) {
        return (
            <UpgradeTip from={kind}>
                <Trans>
                    <GmLensLink>Farcaster OG badge</GmLensLink> detected. Continue to connect your Farcaster account to
                    upgrade your OG badge.
                </Trans>
            </UpgradeTip>
        );
    }
    if (isMine && kind === FarcasterOgBadgeKind.Farcaster) {
        return (
            <UpgradeTip from={kind}>
                <Trans>
                    <GmLensLink>Farcaster OG badge</GmLensLink> detected. Continue to connect your Lens account to
                    upgrade your OG badge.
                </Trans>
            </UpgradeTip>
        );
    }
    return (
        <Trans>
            <GmLensLink>Farcaster OG Badge</GmLensLink> - Awarded to users who verified their Farcaster accounts on
            Lens.
        </Trans>
    );
}

const FarcasterOgBadge = memo(function FarcasterOgBadge({
    kind,
    profile,
    className,
}: {
    kind: FarcasterOgBadgeKind;
    profile: Profile;
    className?: string;
}) {
    // Firefly keys a Lens identity by handle, not by the account address in profileId.
    const isMine = useIsMyRelatedProfile(profile.source, resolveFireflyProfileId(profile) ?? '');
    const Icon = iconByKind[kind];
    return (
        <Tooltip
            content={<FarcasterOgTip kind={kind} isMine={isMine} />}
            placement="top"
            interactive
            appendTo={() => document.body}
        >
            <Icon className={className} width={16} height={15} />
        </Tooltip>
    );
});

export const farcasterOgBadge: ProfileBadgeDefinition<FarcasterOgBadgeKind> = {
    key: 'farcaster-og',
    surfaces: [ProfileBadgeSurface.Post, ProfileBadgeSurface.HoverCard, ProfileBadgeSurface.ProfilePage],
    query(target) {
        if (target.type !== 'profile') return null;
        const { source, profileId } = target.profile;
        if (source !== Source.Lens && source !== Source.Farcaster) return null;
        // One malformed id fails the whole batch, so only well-formed ids are sent.
        const valid = source === Source.Lens ? isValidAddressEthereum(profileId) : FARCASTER_FID_RE.test(profileId);
        if (!valid) return null;
        return {
            queryKey: ['farcaster-og-badge', source, profileId],
            queryFn: () => fetchFarcasterOgBadge(source, profileId),
        };
    },
    render(kind, className, target) {
        if (target.type !== 'profile') return null;
        return <FarcasterOgBadge kind={kind} profile={target.profile} className={className} />;
    },
};

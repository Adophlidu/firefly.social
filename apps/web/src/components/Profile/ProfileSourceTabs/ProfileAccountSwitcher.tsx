'use client';

import { Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import type { FireflyIdentity, WalletProfile } from '@dimensiondev/types/firefly';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuButton as HeadlessMenuButton } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { first } from 'lodash-es';
import { useState } from 'react';

import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { ProfileMenuItem, TopProfileMenuItem } from '#/components/Profile/ProfileSourceTabs/ProfileMenuItems.js';
import {
    isActiveSourceGroup,
    useProfileSourceGroups,
} from '#/components/Profile/ProfileSourceTabs/useProfileSourceGroups.js';
import { isPrivyMPCWallet } from '#/helpers/isMPCWallet.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { stopPropagation } from '#/helpers/stopEvent.js';

function isPrivyOrigin(origin: unknown) {
    return !!origin && isPrivyMPCWallet(origin as WalletProfile);
}

/** The ▾ next to the profile name: lists every linked account of the active platform. */
export function ProfileAccountSwitcher({
    identity,
    identityFromUrl,
}: {
    identity: FireflyIdentity;
    identityFromUrl: FireflyIdentity;
}) {
    const [isWalletProfilesExpanded, setIsWalletProfilesExpanded] = useState(false);
    const groups = useProfileSourceGroups(identity, identityFromUrl);
    const group = groups.find(({ source }) => isActiveSourceGroup(source, identity));
    const defaultProfile = first(group?.profiles);
    if (!group || !defaultProfile || group.profiles.length <= 1) return null;

    const isWalletProfile = group.source === Source.Wallet;
    const shouldCollapse =
        isWalletProfile &&
        !isWalletProfilesExpanded &&
        group.profiles.some((profile) => isPrivyOrigin(profile.__origin__));
    const visibleProfiles = shouldCollapse
        ? group.profiles.filter((profile) => profile.isDefault || isPrivyOrigin(profile.__origin__))
        : group.profiles;
    const hasCollapsedProfiles = shouldCollapse && visibleProfiles.length < group.profiles.length;

    return (
        <MoreActionMenu
            loginRequired={false}
            menuOnClick={stopPropagation}
            menuButton={
                <HeadlessMenuButton
                    aria-label={t`Switch account`}
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-line text-main outline-none hover:bg-lightBg focus-visible:ring-2 focus-visible:ring-highlight"
                >
                    <ChevronDownIcon width={16} height={16} />
                </HeadlessMenuButton>
            }
            onMenuOpenChange={(open) => {
                if (!open && isWalletProfile) setIsWalletProfilesExpanded(false);
            }}
        >
            {/* Headless UI sets an inline max-height from this variable, so a max-h class alone is ignored. */}
            <MenuGroup
                anchor="bottom start"
                className="no-scrollbar [--anchor-max-height:360px]"
                onClick={stopPropagation}
            >
                <TopProfileMenuItem profile={defaultProfile} identity={identity} />
                {visibleProfiles.map((profile) => {
                    const isDefaultProfile = isSameFireflyIdentity(profile.identity, defaultProfile.identity);
                    if (
                        isDefaultProfile &&
                        (!isWalletProfile || envs.external.NEXT_PUBLIC_WALLET_MIX === STATUS.Disabled)
                    )
                        return null;
                    return <ProfileMenuItem profile={profile} key={profile.identity.id} />;
                })}
                {hasCollapsedProfiles ? (
                    // Not a MenuItem: expanding keeps the menu open.
                    <MenuButton onClick={() => setIsWalletProfilesExpanded(true)}>
                        <span className="font-bold leading-[22px] text-second">
                            <Trans>View all</Trans>
                        </span>
                    </MenuButton>
                ) : null}
            </MenuGroup>
        </MoreActionMenu>
    );
}

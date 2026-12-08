'use client';

import { SORTED_PROFILE_SOURCES } from '@dimensiondev/constants/computed';
import type { ProfilePageSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import type { FireflyIdentity, FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { isSameConnectionAddress } from '@dimensiondev/web3/utils/isSameConnectionAddress';
import { useQuery } from '@tanstack/react-query';
import { useContext, useMemo } from 'react';

import { useSortFireflyProfiles } from '#/components/Profile/ProfileSourceTabs/useSortFireflyProfiles.js';
import { ProfileContext } from '#/contexts/ProfileContext.js';
import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { isPrivyMPCWallet } from '#/helpers/isMPCWallet.js';
import { isSameFireflyIdentity } from '#/helpers/isSameFireflyIdentity.js';
import { useAllConnections } from '#/hooks/useAllConnections.js';
import { useIsMyRelatedProfile } from '#/hooks/useIsMyRelatedProfile.js';
import { getAllRelatedProfilesWithDefault } from '#/services/getAllRelatedProfilesWithDefault.js';

interface ProfileSourceGroup {
    source: ProfilePageSource;
    /** Sorted; the first one is the account the source icon opens. */
    profiles: FireflyProfile[];
}

/** The related accounts of a profile page, grouped by source in display order. */
export function useProfileSourceGroups(identity: FireflyIdentity, identityFromUrl: FireflyIdentity) {
    const { profiles: initialProfiles } = useContext(ProfileContext);
    const isMyProfile = useIsMyRelatedProfile(identity.source, identity.id);
    // Firefly can't look up a Lens custom-namespace route id or a wallet domain slug; use the resolved address.
    const lookupIdentity =
        identity.source === Source.Lens || identity.source === Source.Wallet || identity.source === Source.WalletMix
            ? identity
            : identityFromUrl;
    const { data } = useQuery({
        queryKey: ['logged-in-firefly-profiles', lookupIdentity.source, lookupIdentity.id],
        // The Firefly tab loads its related profiles by uid on the server.
        enabled: isMyProfile && identity.source !== Source.Firefly,
        queryFn: async () => {
            try {
                const relatedProfiles = await getAllRelatedProfilesWithDefault({
                    source: lookupIdentity.source as ProfilePageSource,
                    id: lookupIdentity.id,
                });
                return formatFireflyProfilesFromWalletProfiles(relatedProfiles) as FireflyProfile[];
            } catch {
                return null;
            }
        },
        initialData: initialProfiles,
    });
    // Related profiles looked up by a social or wallet identity carry no primary flag on wallets;
    // the owner's connections do (the settings star), so the primary wallet sorts first (FW-8401).
    const { data: connections } = useAllConnections({ enabled: isMyProfile });
    const profiles = useMemo(() => {
        const list = data || initialProfiles;
        const primaryWallets = isMyProfile
            ? [...(connections?.evmConnections ?? []), ...(connections?.solanaConnections ?? [])].filter(
                  (connection) => connection.isDefault,
              )
            : [];
        if (!primaryWallets.length) return list;
        return list.map((profile) =>
            profile.identity.source === Source.Wallet &&
            !profile.isDefault &&
            primaryWallets.some((wallet) =>
                isSameConnectionAddress(wallet.platform, wallet.address, profile.identity.id),
            )
                ? { ...profile, isDefault: true }
                : profile,
        );
    }, [data, initialProfiles, isMyProfile, connections]);
    const sortFireflyProfiles = useSortFireflyProfiles();

    return useMemo<ProfileSourceGroup[]>(
        () =>
            SORTED_PROFILE_SOURCES.map((source) => ({
                source,
                profiles: profiles
                    .filter((profile) => profile.identity.source === source)
                    // Firefly-hosted wallets belong to the Firefly tab, unless one is the page being viewed.
                    .filter(
                        (profile) =>
                            source !== Source.Wallet ||
                            !isPrivyOrigin(profile.__origin__) ||
                            isSameFireflyIdentity(profile.identity, identity),
                    )
                    .sort((a, b) => sortFireflyProfiles(source, identity, a, b)),
            })).filter((group) => group.profiles.length > 0),
        [profiles, identity, sortFireflyProfiles],
    );
}

function isPrivyOrigin(origin: unknown) {
    return !!origin && isPrivyMPCWallet(origin as WalletProfile);
}

export function isActiveSourceGroup(source: ProfilePageSource, identity: FireflyIdentity) {
    return identity.source === source || (source === Source.Wallet && identity.source === Source.WalletMix);
}

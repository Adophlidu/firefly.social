import { Source } from '@dimensiondev/enums';
import type { FireflyAccountProfile, WalletProfiles } from '@dimensiondev/types/firefly';
import { skipToken, useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { getFireflyLensProfileUid, isFireflyLensProfile } from '#/helpers/isFireflyLensProfile.js';
import { getAllRelatedProfileInfo } from '#/providers/firefly/endpoint/getAllRelatedProfileInfo.js';

export interface FireflyAccountOfLensProfile {
    /** The profile is a Firefly-created Lens account. */
    enabled: boolean;
    /** The uid from the handle, set only once the Firefly account confirms it. */
    uid: string | null;
    account: FireflyAccountProfile | null;
    relatedProfile: WalletProfiles | null;
    isLoading: boolean;
}

/**
 * The Firefly account behind a Firefly-created Lens account (`ff-<uid>`). The backend has no
 * Lens-account → Firefly-account lookup, so the uid comes from the handle; it is trusted only when
 * the account fetched by that uid answers with the same uid, which keeps a stale handle (FW-8165)
 * from linking to a missing or different profile. Disabled (no request) for every other profile.
 */
export function useFireflyAccountOfLensProfile(profile: {
    source: string;
    handle?: string | null;
}): FireflyAccountOfLensProfile {
    const enabled = isFireflyLensProfile(profile);
    const handleUid = getFireflyLensProfileUid(profile);
    const query = useQuery({
        // Same request and key as useFireflyProfileByIdentity({ source: Firefly, id: uid }).
        queryKey: ['firefly-profile', Source.Firefly, handleUid],
        queryFn: handleUid ? () => getAllRelatedProfileInfo({ uid: handleUid }) : skipToken,
        staleTime: STALE_TIMES.MINUTE_10,
        refetchOnMount: false,
        refetchOnWindowFocus: false,
    });

    const relatedProfile = query.data?.account?.uid === handleUid ? query.data : null;
    return {
        enabled,
        uid: relatedProfile ? handleUid : null,
        account: relatedProfile?.account ?? null,
        relatedProfile,
        isLoading: !!handleUid && query.isLoading,
    };
}

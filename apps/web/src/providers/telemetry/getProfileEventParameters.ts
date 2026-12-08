import type { SocialSource } from '@dimensiondev/enums';
import { SessionType, Source } from '@dimensiondev/enums';
import { UnreachableError } from '@dimensiondev/utils/error';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';

import { getCurrentProfileFromStorage } from '#/helpers/getCurrentProfileFromStorage.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { fireflyLensSessionHolder } from '#/providers/firefly-lens/SessionHolder.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import type {
    BskyEventParameters,
    FarcasterEventParameters,
    LensEventParameters,
    TwitterEventParameters,
} from '#/providers/types/Telemetry.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

export interface ProfileEventOptions {
    useFireflyLensAccount?: boolean;
}

export interface ProfileEventIdentity {
    profileId: string;
    handle: string;
}

export function getFireflyLensProfileIdentity(): ProfileEventIdentity | null {
    const profile =
        useFireflyLensProfileStore.getState().currentProfile ?? getCurrentProfileFromStorage(Source.FireflyLens);
    if (profile) return { profileId: profile.profileId, handle: profile.handle };

    const sessionProfileId = fireflyLensSessionHolder.session?.profileId;
    if (sessionProfileId) return { profileId: sessionProfileId, handle: '' };

    return null;
}

export function resolveSelfProfileIdentity(
    source: SocialSource,
    options?: ProfileEventOptions,
): ProfileEventIdentity | null {
    if (source === Source.Lens && options?.useFireflyLensAccount) {
        return getFireflyLensProfileIdentity();
    }

    const stored = getCurrentProfileFromStorage(source);
    if (stored) return { profileId: stored.profileId, handle: stored.handle };

    // Firefly-Lens-only users have no external Lens profile in `lens-state`; fall back
    // to their Firefly Lens account so Lens post/profile actions (e.g. sharing a Take) still report.
    if (source === Source.Lens) {
        return getFireflyLensProfileIdentity();
    }

    return null;
}

export function getSelfProfileEventParameters(source: SocialSource, options?: ProfileEventOptions) {
    const selfProfile = resolveSelfProfileIdentity(source, options);
    if (!selfProfile) throw new Error(`Not profile found, source = ${source}.`);

    switch (source) {
        case Source.Farcaster:
            return {
                farcaster_id: selfProfile.profileId,
                farcaster_handle: selfProfile.handle,
            };
        case Source.Lens:
            return {
                lens_id: selfProfile.profileId,
                lens_handle: selfProfile.handle,
            };
        case Source.Twitter:
            return {
                x_id: selfProfile.profileId,
                x_handle: selfProfile.handle,
            };
        case Source.Bsky:
            return {
                bsky_id: selfProfile.profileId,
                bsky_handle: selfProfile.handle,
            };
        default:
            safeUnreachable(source);
            throw new UnreachableError('source', source);
    }
}

export function getProfileEventParameters(profile: Profile, options?: ProfileEventOptions) {
    const fireflySession = getSessionFromStorage(SessionType.Firefly);
    if (!fireflySession) throw new Error('Firefly account id is missing.');

    const source = profile.source;
    if (!source) throw new Error(`Not source found, source = ${source}.`);

    const selfProfile = resolveSelfProfileIdentity(source, options);
    if (!selfProfile) throw new Error(`Not profile found, source = ${source}.`);

    switch (source) {
        case Source.Farcaster:
            return {
                firefly_account_id: fireflySession.accountIdForEvent,
                farcaster_handle: selfProfile.handle,
                farcaster_id: selfProfile.profileId,
                target_farcaster_id: profile.profileId,
                target_farcaster_handle: profile.handle,
            } satisfies FarcasterEventParameters;
        case Source.Lens:
            return {
                firefly_account_id: fireflySession.accountIdForEvent,
                lens_handle: selfProfile.handle,
                lens_id: selfProfile.profileId,
                target_lens_id: profile.profileId,
                target_lens_handle: profile.handle,
            } satisfies LensEventParameters;
        case Source.Twitter:
            return {
                firefly_account_id: fireflySession.accountIdForEvent,
                x_handle: selfProfile.handle,
                x_id: selfProfile.profileId,
                target_x_id: profile.profileId,
                target_x_handle: profile.handle,
            } satisfies TwitterEventParameters;
        case Source.Bsky:
            return {
                firefly_account_id: fireflySession.accountIdForEvent,
                bsky_handle: selfProfile.handle,
                bsky_id: selfProfile.profileId,
                target_bsky_id: profile.profileId,
                target_bsky_handle: profile.handle,
            } satisfies BskyEventParameters;
        default:
            safeUnreachable(source);
            throw new UnreachableError('source', source);
    }
}

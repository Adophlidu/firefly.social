import type { Profile } from '#/providers/types/SocialMedia.js';

/** Whitelist: only listed fields survive. Add any new rendered field here, or it'll be
 *  missing from SSR (ProfileContextProvider refetches the full profile after hydration). */
export function compactProfileForPageTransfer(profile: Profile): Profile {
    return {
        profileId: profile.profileId,
        profileSource: profile.profileSource,
        source: profile.source,
        displayName: profile.displayName,
        handle: profile.handle,
        fullHandle: profile.fullHandle,
        namespace: profile.namespace,
        pfp: profile.pfp,
        bio: profile.bio,
        followerCount: profile.followerCount,
        followingCount: profile.followingCount,
        status: profile.status,
        verified: profile.verified,
        protected: profile.protected,
        signless: profile.signless,
        isProUser: profile.isProUser,
        fifaCampCountryCode: profile.fifaCampCountryCode,
        fifaCampCountryLogo: profile.fifaCampCountryLogo,
    };
}

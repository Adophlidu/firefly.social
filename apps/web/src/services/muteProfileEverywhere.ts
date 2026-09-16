import { muteProfileAll } from '#/providers/firefly/endpoint/muteProfileAll.js';
import type { FireflyIdentity } from '#/providers/types/Firefly.js';
import { muteAllSocialProfiles } from '#/services/muteAllSocialProfiles.js';

export async function muteProfileEverywhere(identity: FireflyIdentity) {
    const [fireflyResult, socialProfilesResult] = await Promise.allSettled([
        muteProfileAll(identity),
        muteAllSocialProfiles(identity),
    ]);
    const mutedIdentities = socialProfilesResult.status === 'fulfilled' ? socialProfilesResult.value : [];
    const relationships =
        fireflyResult.status === 'fulfilled'
            ? [...mutedIdentities, { snsId: identity.id, snsPlatform: identity.source }]
            : mutedIdentities;
    const errors = [fireflyResult, socialProfilesResult].flatMap((result) =>
        result.status === 'rejected' ? [result.reason] : [],
    );

    return { relationships, errors };
}

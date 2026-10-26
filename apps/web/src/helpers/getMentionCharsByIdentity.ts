import type { SocialSource } from '@dimensiondev/enums';
import { CharTag, FireflyPlatform, Source } from '@dimensiondev/enums';
import type { FireflyIdentity, FireflyProfile } from '@dimensiondev/types/firefly';
import { compact } from 'lodash-es';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getCurrentAvailableSources } from '#/helpers/getCurrentAvailableSources.js';
import { resolveFireflyPlatform } from '#/helpers/resolveFireflyPlatform.js';
import { getAllPlatformProfileByIdentity } from '#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js';
import type { MentionChars } from '#/types/chars.js';

function getMatchedMentionProfile(fireflyProfiles: FireflyProfile[], source: SocialSource) {
    const defaultProfile = fireflyProfiles.find((profile) => profile.identity.source === source && profile.isDefault);
    if (defaultProfile) return defaultProfile;

    return fireflyProfiles.find((profile) => profile.identity.source === source) || null;
}

export async function getMentionCharsByIdentity(identity: FireflyIdentity, targetSource?: SocialSource) {
    const loggedInSources = getCurrentAvailableSources();
    if (!loggedInSources.length) return null;
    if (targetSource && !loggedInSources.includes(targetSource)) return null;

    const fireflyProfiles = await queryClient.fetchQuery<FireflyProfile[]>({
        queryKey: ['related-profiles', identity.source, identity.id],
        staleTime: STALE_TIMES.HOUR_1,

        queryFn: () => getAllPlatformProfileByIdentity(identity, false),
    });

    let mentionProfiles: FireflyProfile[] = [];
    if (targetSource) {
        mentionProfiles = compact([getMatchedMentionProfile(fireflyProfiles, targetSource)]);
    } else {
        mentionProfiles = compact(loggedInSources.map((x) => getMatchedMentionProfile(fireflyProfiles, x)));
    }
    if (!mentionProfiles.length) return null;

    return {
        tag: CharTag.MENTION,
        visible: true,
        content: `@${mentionProfiles[0].displayName}`,
        profiles: compact(
            mentionProfiles.map((profile) => {
                const source = profile.identity.source;
                const platform = source === Source.Bsky ? FireflyPlatform.Bsky : resolveFireflyPlatform(source);
                if (!platform) return null;

                return {
                    platform_id: profile.identity.id,
                    platform,
                    // a custom Lens namespace lives only in the full handle; it decides how the mention is written
                    handle:
                        source === Source.Lens && !profile.handle.startsWith('lens/')
                            ? profile.handle
                            : profile.displayName,
                    name: profile.displayName,
                    hit: true,
                    score: 1,
                };
            }),
        ),
    } as MentionChars;
}

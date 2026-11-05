import { RelevantPeopleCard } from '#/components/ProfileRightSidebar/RelevantPeopleCard.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isProfilePageSource } from '#/helpers/isSource.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { logger } from '#/libs/Logger.js';
import { getProfilePageData } from '#/providers/firefly/metadata/getProfilePageData.js';

interface Props {
    params: Promise<{ source: string; id: string }>;
}

/**
 * Server half of the Relevant people card. Same arguments as the profile layout, so the
 * cached fetches behind getProfilePageData are shared with it rather than repeated.
 */
export async function ProfileRelevantPeople({ params }: Props) {
    const { source: sourceInUrl, id } = await params;
    const source = resolveSourceFromUrlNoFallback(sourceInUrl);
    // login-required sources resolve the profile on the client; the page shows the login fallback
    if (!source || !isProfilePageSource(source) || isRequestedLoginSource(source)) return null;

    try {
        const { socialProfile } = await getProfilePageData(source, id);
        return socialProfile ? <RelevantPeopleCard profile={socialProfile} /> : null;
    } catch (error) {
        // the page itself reports the failure; the aside just drops the card
        logger.warn('[profile-aside] relevant people unavailable', { source, id, error });
        return null;
    }
}

import { RelevantPeopleCard } from '#/components/ProfileRightSidebar/RelevantPeopleCard.js';
import { getProfileHandleKey } from '#/helpers/getProfileHandleKey.js';
import { isRequestedLoginSource } from '#/helpers/isRequestedLoginSource.js';
import { isSocialSource } from '#/helpers/isSource.js';
import { isValidPostId } from '#/helpers/postId.js';
import { resolveSourceFromUrlNoFallback } from '#/helpers/resolveSource.js';
import { logger } from '#/libs/Logger.js';
import { getPostDetailPageData } from '#/providers/firefly/metadata/getPostDetailPageData.js';
import { getSocialProfileByHandlePageData } from '#/providers/firefly/metadata/getSocialProfilePageData.js';

interface Props {
    params: Promise<{ source: string; id: string }>;
}

/**
 * Server half of the Relevant people card on a post. The person is the author.
 * The post fetch is the same cached call as the detail page; the profile fetch
 * restores the bio, which the post payload strips.
 */
export async function PostRelevantPeople({ params }: Props) {
    const { source: sourceInUrl, id } = await params;
    const source = resolveSourceFromUrlNoFallback(sourceInUrl);
    // X resolves on the client; the page shows the login fallback and this card has nothing to render.
    if (!source || !isSocialSource(source) || isRequestedLoginSource(source) || !isValidPostId(source, id)) {
        return null;
    }

    try {
        const { post } = await getPostDetailPageData(source, id);
        const author = post?.author;
        if (!author) return null;

        const handle = getProfileHandleKey(author);
        let profile = null;
        if (handle) {
            try {
                profile = await getSocialProfileByHandlePageData(author.source, handle);
            } catch (error) {
                logger.warn('[post-aside] author profile unavailable', { source, id, error });
            }
        }

        return <RelevantPeopleCard profile={profile ?? author} />;
    } catch (error) {
        // the page itself reports the failure; the aside just drops the card
        logger.warn('[post-aside] relevant people unavailable', { source, id, error });
        return null;
    }
}

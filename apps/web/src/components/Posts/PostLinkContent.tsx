import { useRouter } from '@bprogress/next';
import { PostType } from '@dimensiondev/enums';
import { Player } from '@dimensiondev/ui/Player';
import { isLinkMatchingHost } from '@dimensiondev/utils/isLinkMatchingHost';
import { memo, useMemo } from 'react';

import { ArticleBody } from '#/components/Article/ArticleBody.js';
import { TwitterArticleBody } from '#/components/Article/TwitterArticleBody.js';
import { TokenCard } from '#/components/EmbedCards/TokenCard.js';
import { CollapsedFrames } from '#/components/Frame/CollapsedFrames.js';
import { FrameLayout } from '#/components/Frame/Layout.js';
import { OembedLayout } from '#/components/Oembed/index.js';
import { checkIfHasRedPacket } from '#/components/Posts/PostBodyContent.js';
import { PredictionEventCard } from '#/components/Posts/PredictionEventCard.js';
import { PredictionProfileCard } from '#/components/Posts/PredictionProfileCard.js';
import { PureLink } from '#/components/Posts/PureLink.js';
import { Quote } from '#/components/Posts/Quote.js';
import { TweetSpace } from '#/components/Posts/TweetSpace.js';
import { SnapLayout } from '#/components/Snap/Layout.js';
import { SnapshotBody } from '#/components/Snapshot/SnapshotBody.js';
import { TWITTER_ARTICLE_REGEX } from '#/constants/regexp.js';
import { getArticleUrl } from '#/helpers/getArticleUrl.js';
import { hasPostImageAttachments } from '#/helpers/getPostPreviewAttachments.js';
import { parseFarcasterTokenUrl } from '#/helpers/parseFarcasterTokenUrl.js';
import type { ClassifyPostLinkResult } from '#/providers/firefly/worker/getClassifyPostLinks.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostLinkContentProps {
    data: ClassifyPostLinkResult | null;
    url: string;
    post: Post;
    isInCompose?: boolean;
    disableAnimate?: boolean;
    /** Forces a large OG card into the minimized layout; set by PostLinksMultiple
     *  when frames or other rich embeds share the post. */
    forceMinimizedOembed?: boolean;
    /** Feed: frames / mini apps launch from the action bar; the full card shows only once expanded. */
    collapseFrames?: boolean;
}

export const PostLinkContent = memo<PostLinkContentProps>(function PostLinkContent({
    data,
    url,
    post,
    isInCompose,
    disableAnimate = false,
    forceMinimizedOembed,
    collapseFrames = false,
}) {
    const router = useRouter();

    const farcasterToken = useMemo(() => parseFarcasterTokenUrl(url), [url]);

    const isMinimizedLargeOembed = useMemo(() => {
        if (!data?.oembed?.og.isLarge) return false;
        const hasAttachments = !!post.metadata.content?.attachments?.length;
        if (hasAttachments) return true;
        if (checkIfHasRedPacket(post)) return true;
        if (post.poll) return true;
        return !!forceMinimizedOembed;
    }, [data?.oembed?.og.isLarge, post, forceMinimizedOembed]);

    const quote = useMemo(() => {
        if (!data?.quote) return null;
        if (post.type === PostType.Mirror && post.parentPostId === data.quote.postId) return null;
        if (data.quote.postId === post.postId || data.quote.postId === post.quoteOn?.postId) return null;
        return data.quote;
    }, [data?.quote, post]);

    const collapsedFrames = useMemo(
        () => (collapseFrames && data?.frame ? [{ frame: data.frame, url }] : null),
        [collapseFrames, data?.frame, url],
    );

    // If the url occurs in the content, it might be rendered as an embed card as well.
    const isInContent = !!post.metadata.content?.content?.includes(url);
    const isTwitterArticleUrl = TWITTER_ARTICLE_REGEX.test(url);
    // Images already carry the post visually; skip the OG and plain link cards.
    const hasImages = hasPostImageAttachments(post);

    // TwitterArticleBody already renders the article this tweet publishes.
    if (isTwitterArticleUrl && post.metadata.article) return null;

    if (farcasterToken) {
        return <TokenCard className="mt-2" address={farcasterToken.address} />;
    }

    if (!data) {
        if (isInContent && !hasImages) return <PureLink url={url} className="mt-2" />;
        return null;
    }

    return (
        <>
            {data.article ? (
                <ArticleBody
                    article={data.article}
                    onClick={() => {
                        if (isInCompose) return;

                        if (!data.article || data.article.author.isMuted) return;

                        const selection = window.getSelection();
                        if (selection && selection.toString().length !== 0) return;

                        router.push(getArticleUrl(data.article));
                        return;
                    }}
                />
            ) : null}
            {data.xArticle ? (
                <TwitterArticleBody
                    cover={data.xArticle.cover}
                    title={data.xArticle.title}
                    content={data.xArticle.previewText}
                    oembedUrls={[url]}
                />
            ) : null}
            {quote ? <Quote disableAnimate={disableAnimate} post={quote} /> : null}
            {data.snapshot && !isInCompose ? (
                <SnapshotBody snapshot={data.snapshot} link={url} postId={post.postId} />
            ) : null}
            {data.html ? (
                <Player html={data.html} isSpotify={isLinkMatchingHost(url, 'open.spotify.com', false)} />
            ) : null}
            {data.snap ? <SnapLayout snap={data.snap} post={post} /> : null}
            {collapsedFrames ? (
                <CollapsedFrames frames={collapsedFrames} post={post} />
            ) : data.frame ? (
                <FrameLayout frame={data.frame} post={post} />
            ) : null}
            {data.prediction_event ? <PredictionEventCard event={data.prediction_event} /> : null}
            {data.prediction_profile ? <PredictionProfileCard profile={data.prediction_profile} /> : null}
            {data.oembed && !post.quoteOn && !isTwitterArticleUrl && !hasImages ? (
                <OembedLayout data={data.oembed} minimized={isMinimizedLargeOembed} />
            ) : null}
            {data.spaceId ? <TweetSpace spaceId={data.spaceId} /> : null}
        </>
    );
});

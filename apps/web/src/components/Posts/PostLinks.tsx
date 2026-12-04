'use client';

import { SUPPORTED_MULTIPLE_EMBED_SOURCES } from '@dimensiondev/constants/computed';
import type { SocialSource } from '@dimensiondev/enums';
import { isSameUrl } from '@dimensiondev/utils/isSameUrl';
import { removeAtEnd } from '@dimensiondev/utils/removeAtEnd';
import { compact, last, uniq } from 'lodash-es';
import { memo, useEffect, useMemo } from 'react';

import { CollapsedFrames } from '#/components/Frame/CollapsedFrames.js';
import { FrameSwiper } from '#/components/Posts/FrameSwiper.js';
import { PostLinkContent } from '#/components/Posts/PostLinkContent.js';
import { LINK_MARK_RE } from '#/constants/linkRegExp.js';
import { readChars } from '#/helpers/chars.js';
import { createDummyPost } from '#/helpers/createDummyPost.js';
import { hasPostImageAttachments } from '#/helpers/getPostPreviewAttachments.js';
import { patchPostQueryData } from '#/helpers/patchPostQueryData.js';
import { resolveAllOembedUrls, resolveOembedUrl } from '#/helpers/resolveOembedUrl.js';
import { useClassifyPostLink, useClassifyPostLinks } from '#/hooks/useClassifyPostLink.js';
import type { ClassifyPostLinkResult } from '#/providers/firefly/worker/getClassifyPostLinks.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { Chars } from '#/types/chars.js';
import type { ComposeType } from '#/types/compose.js';
import type { Frame } from '#/types/frame.js';

/**
 * Returns a stable identity key for a classified result so that two different
 * oembedUrls that resolve to the same content (e.g. a snap API URL and its
 * regular page URL) are treated as duplicates and only rendered once.
 * Returns null for result types that don't need content-level dedup (oembed
 * link cards are already handled by the lastOpenGraph logic).
 */
function getResultDedupeKey(result: ClassifyPostLinkResult): string | null {
    // snap.url is set by the worker to the input URL, so two different oembedUrls
    // that serve identical snap content (e.g. /api/farcaster/snap/… vs /clanker/…)
    // will have different snap.url values. Use the rendered UI tree as the identity
    // instead — same content means same ui.root + ui.elements.
    if (result.snap) return `snap:${JSON.stringify(result.snap.ui)}`;
    if (result.frame) {
        const frameUrl = result.frame.x_version === 1 ? result.frame.url : result.frame.x_url;
        return `frame:${frameUrl}`;
    }
    if (result.article?.id) return `article:${result.article.id}`;
    if (result.xArticle?.id) return `xArticle:${result.xArticle.id}`;
    if (result.snapshot?.id) return `snapshot:${result.snapshot.id}`;
    if (result.collection?.contract_address) return `collection:${result.collection.contract_address}`;
    if (result.quote?.postId) return `quote:${result.quote.postId}`;
    if (result.prediction_event?.id) return `prediction_event:${result.prediction_event.id}`;
    if (result.prediction_profile?.wallet) return `prediction_profile:${result.prediction_profile.wallet}`;
    if (result.spaceId) return `space:${result.spaceId}`;
    return null;
}

interface Props {
    post: Post;
    isInCompose?: boolean;
    disableAnimate?: boolean;
    hasRpPayload?: boolean;
    hasPoll?: boolean;
    /** Post detail page: frames render as full cards instead of the action-bar entry. */
    isDetail?: boolean;
    /** Links already laid out with the post's media (see getPostMediaLinks). */
    excludeUrls?: string[];
}

function isExcludedUrl(url: string, excludeUrls?: string[]) {
    return !!excludeUrls?.some((x) => isSameUrl(x, url));
}

function PostLinksSingle({ post, isInCompose = false, disableAnimate = false, isDetail = false, excludeUrls }: Props) {
    const url = resolveOembedUrl(post);
    const { isLoading, error, data = null } = useClassifyPostLink(url);

    const content = post.metadata.content?.content;
    const hasImages = hasPostImageAttachments(post);
    useEffect(() => {
        if (!url || !content) return;
        // With images the OG card may be hidden, so keep the link in the text until we know.
        if (isLoading && hasImages) return;

        const og = data?.oembed?.og;
        // Imageless OG renders nothing (OpenGraphCard); keep the link in the text.
        const isEmptyOg = !!og && !og.image;
        // An OG-only result renders nothing when the post has images; keep the link in the text.
        const isHiddenOg = hasImages && !!data?.oembed && !getResultDedupeKey(data) && !data.html;

        if (isLoading || (data && !isEmptyOg && !isHiddenOg)) {
            patchPostQueryData(post.source, post.postId, (draft) => {
                if (draft.metadata.content?.content) {
                    draft.metadata.content.truncatedContent = removeAtEnd(draft.metadata.content.content, url);
                }
            });
            return;
        }
        patchPostQueryData(post.source, post.postId, (draft) => {
            if (draft.metadata.content?.content) {
                draft.metadata.content.truncatedContent = draft.metadata.content.content;
            }
        });
    }, [data, url, content, post.source, post.postId, isLoading, hasImages]);

    // An excluded link still runs the effect above, so it leaves the text like a rendered card.
    if (!url || isLoading || error || isExcludedUrl(url, excludeUrls)) return null;

    return (
        <PostLinkContent
            data={data}
            url={url}
            post={post}
            isInCompose={isInCompose}
            disableAnimate={disableAnimate}
            collapseFrames={!isInCompose && !isDetail}
        />
    );
}

function PostLinksMultiple({
    post,
    isInCompose = false,
    disableAnimate = false,
    hasRpPayload = false,
    isDetail = false,
    excludeUrls,
}: Props) {
    // Stabilize the URL array so it doesn't thrash memo dependencies on every render.
    const urls = useMemo(() => resolveAllOembedUrls(post), [post]);
    const hasImages = hasPostImageAttachments(post);
    const { isLoading, data: rawData } = useClassifyPostLinks(urls);

    const processed = useMemo(() => {
        if (!rawData?.length) return null;

        // Single pass: dedup by content identity, build URL→result index, collect
        // frames and snap hostnames — avoids 4-5 separate filter/find passes.
        const seenKeys = new Set<string>();
        const data: typeof rawData = [];
        const frames: typeof rawData = [];
        const richContentHostnames = new Set<string>();
        const dataByUrl = new Map<string, (typeof rawData)[number]>();

        for (const item of rawData) {
            if (isExcludedUrl(item.url, excludeUrls)) continue;
            const key = getResultDedupeKey(item.result);
            if (key && seenKeys.has(key)) continue;
            if (key) seenKeys.add(key);
            data.push(item);
            dataByUrl.set(item.url, item);
            if (item.result.frame) frames.push(item);
            const {
                snap,
                frame,
                article,
                xArticle,
                snapshot,
                collection,
                quote,
                prediction_event,
                prediction_profile,
            } = item.result;
            if (
                snap ||
                frame ||
                article ||
                xArticle ||
                snapshot ||
                collection ||
                quote ||
                prediction_event ||
                prediction_profile
            ) {
                try {
                    richContentHostnames.add(new URL(item.url).hostname);
                } catch {}
            }
        }

        // O(1) lookup via Map instead of O(n) Array.find per URL.
        const openGraphs = compact(
            urls.map((url) => {
                if (isExcludedUrl(url, excludeUrls)) return null;
                const matched = dataByUrl.get(url);
                if (matched?.result.oembed) return { url, result: matched.result };
                return !matched ? { url, result: null } : null;
            }),
        );

        const otherLinks =
            frames.length > 1
                ? data.filter((x) => !x.result.oembed && !x.result.frame)
                : data.filter((x) => !x.result.oembed);

        // Suppress the oembed link preview when a snap from the same host is already
        // shown — the snap card is a superset of what a plain link preview shows.
        // Images already carry the post visually, so the OG card is dropped too.
        let lastOpenGraph: (typeof openGraphs)[number] | null =
            hasRpPayload || hasImages ? null : (last(openGraphs) ?? null);
        if (lastOpenGraph) {
            try {
                if (richContentHostnames.has(new URL(lastOpenGraph.url).hostname)) lastOpenGraph = null;
            } catch {}
        }
        // Minimize the oembed card when other rich embeds are present; the og
        // payload itself stays unmutated so the cached React Query result is reused.
        const minimizeLastOpenGraph = !!lastOpenGraph && (frames.length >= 1 || otherLinks.length >= 1);

        return { data, frames, otherLinks, lastOpenGraph, minimizeLastOpenGraph };
    }, [rawData, urls, hasRpPayload, hasImages, excludeUrls]);

    // Stabilize the mapped frame list so FrameSwiper's memo() isn't defeated by a
    // freshly-mapped array on every render when `processed` hasn't changed.
    const frameSwiperFrames = useMemo(
        () => processed?.frames.map((x) => ({ frame: x.result.frame as Frame, url: x.url })) ?? null,
        [processed],
    );

    if (isLoading || !processed) return null;

    const { frames, otherLinks, lastOpenGraph, minimizeLastOpenGraph } = processed;
    const collapseFrames = !isInCompose && !isDetail;

    return (
        <>
            {frames.length > 1 && frameSwiperFrames ? (
                collapseFrames ? (
                    <CollapsedFrames frames={frameSwiperFrames} post={post} />
                ) : (
                    <FrameSwiper frames={frameSwiperFrames} post={post} />
                )
            ) : null}
            {compact([...otherLinks, lastOpenGraph]).map((x) => (
                <PostLinkContent
                    key={x.url}
                    data={x.result}
                    url={x.url}
                    post={post}
                    isInCompose={isInCompose}
                    disableAnimate={disableAnimate}
                    forceMinimizedOembed={x === lastOpenGraph ? minimizeLastOpenGraph : undefined}
                    collapseFrames={collapseFrames}
                />
            ))}
        </>
    );
}

export const PostLinks = memo(function PostLinks({
    post,
    isInCompose = false,
    disableAnimate = false,
    hasRpPayload,
    hasPoll,
    isDetail,
    excludeUrls,
}: Props) {
    const urls = resolveAllOembedUrls(post);
    if (urls.length > 1 && SUPPORTED_MULTIPLE_EMBED_SOURCES.includes(post.source)) {
        return (
            <PostLinksMultiple
                post={post}
                isInCompose={isInCompose}
                disableAnimate={disableAnimate}
                hasRpPayload={hasRpPayload}
                isDetail={isDetail}
                excludeUrls={excludeUrls}
            />
        );
    }

    return hasRpPayload || hasPoll ? null : (
        <PostLinksSingle
            post={post}
            isInCompose={isInCompose}
            disableAnimate={disableAnimate}
            isDetail={isDetail}
            excludeUrls={excludeUrls}
        />
    );
});

export function PostLinksInCompose({
    type,
    chars,
    urls,
    source,
    parentPost,
}: {
    type: ComposeType;
    urls: string[];
    chars: Chars;
    source: SocialSource;
    parentPost?: Post | null;
}) {
    const post = useMemo(() => {
        const content = readChars({ chars, strategy: 'visible' });
        const oembedUrls = (content.match(LINK_MARK_RE) || []).filter((url) => {
            const index = content.indexOf(url);
            if (['@'].includes(content[index - 1]) && !url.startsWith('http')) return false;
            return true;
        });
        const oembedUrl = last(uniq([...oembedUrls, ...urls]));

        return {
            ...createDummyPost(source, content, oembedUrl, oembedUrls),
            quoteOn: type === 'quote' ? (parentPost ?? undefined) : undefined,
        } satisfies Post;
    }, [chars, urls, parentPost, source, type]);

    return <PostLinks post={post} isInCompose />;
}

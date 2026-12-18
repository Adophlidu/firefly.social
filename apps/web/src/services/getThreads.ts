import { EMPTY_LIST } from '@dimensiondev/constants';
import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { createPageable } from '@dimensiondev/utils/pageable';

import { isSamePost } from '#/helpers/isSamePost.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { getBskyThreadByPostId } from '#/providers/bsky/getBskyThreadByPostId.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { enrichPostWithFireflyArticle } from '#/services/getPostById.js';

async function getTwitterThreads(post: Post) {
    const posts = await resolveSocialMediaProvider(Source.Twitter).getThreadByPostId(post.postId);
    return createPageable(posts, undefined);
}

async function getBskyThreads(post: Post) {
    const posts = await getBskyThreadByPostId(post.postId);
    const enrichedPosts = await Promise.all(posts.map(enrichPostWithFireflyArticle));
    return createPageable(enrichedPosts, undefined);
}

async function getLensThreads(post: Post) {
    const root = post.root ?? post.commentOn ?? post;
    if (!isSameProfile(root.author, post.author)) return createPageable<Post, undefined>(EMPTY_LIST, undefined);
    // Only short-circuit at the root itself: a reply below a deleted middle post can still
    // reconstruct the thread upward even when root.stats.comments has dropped to 0.
    if (isSamePost(root, post) && !root.stats?.comments) {
        return createPageable<Post, undefined>(EMPTY_LIST, undefined);
    }

    const posts = await resolveSocialMediaProvider(Source.Lens).getThreadByPostId(post.postId, post);
    if (!posts.some((x) => isSamePost(x, post))) return createPageable(EMPTY_LIST, undefined);

    return createPageable(posts, undefined);
}

export async function getThreads(post: Post, source: SocialSource) {
    if (source === Source.Twitter) return getTwitterThreads(post);
    if (source === Source.Bsky) return getBskyThreads(post);
    if (source === Source.Lens) return getLensThreads(post);

    const root = post.root ?? post.commentOn ?? post;
    if (!root?.stats?.comments) return createPageable<Post, undefined>(EMPTY_LIST, undefined);

    if (!isSameProfile(root.author, post.author)) return createPageable<Post, undefined>(EMPTY_LIST, undefined);

    const provider = resolveSocialMediaProvider(source);
    const posts = await provider.getThreadByPostId(root.postId, isSamePost(root, post) ? post : undefined);
    if (!posts.some((x) => isSamePost(x, post))) return createPageable(EMPTY_LIST, undefined);

    return createPageable(posts, undefined);
}

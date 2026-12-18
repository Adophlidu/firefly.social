import { KeyType } from '@dimensiondev/enums';
import { MAX_POST_SIZE_PER_THREAD } from '@dimensiondev/envs/web';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import { isSamePost } from '#/helpers/isSamePost.js';
import { isSameProfile } from '#/helpers/isSameProfile.js';
import { memoizeWithRedis } from '#/helpers/memoizeWithRedis.js';
import { getCommentsByPostId } from '#/providers/lens/getCommentsByPostId.js';
import { getLensPostById } from '#/providers/lens/getLensPostById.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface MemoizedFunction {
    cache: {
        get: (fieldKey: string) => Promise<unknown | null>;
        set: (fieldKey: string, fieldValue: string) => Promise<void>;
        has: (fieldKey: string) => Promise<boolean>;
        delete: (fieldKey: string) => Promise<boolean>;
    };
}

async function fetchThreadAncestors(currentPost: Post, maxDepth: number, visited: Set<string>): Promise<Post[]> {
    const ancestors: Post[] = [];
    let cursor = currentPost;

    while (ancestors.length < maxDepth && cursor.commentOn) {
        const parent = cursor.commentOn;
        if (visited.has(parent.postId) || !isSameProfile(parent.author, currentPost.author)) break;

        visited.add(parent.postId);

        if (!cursor.root || isSamePost(cursor.root, parent)) {
            ancestors.unshift(parent);
            break;
        }

        // The referenced-post fragment omits nested commentOn; fetch the full post to keep walking
        // upward. Lens post(id) still resolves deleted posts, preserving deleted middle nodes.
        const fullParent = await getLensPostById(parent.postId);
        ancestors.unshift(fullParent);
        cursor = fullParent;
    }

    return ancestors;
}

async function fetchThreadDescendants(
    postId: string,
    author: Post['author'],
    maxDepth: number,
    visited: Set<string>,
): Promise<Post[]> {
    if (maxDepth <= 0) return [];

    const authors = isValidAddressEthereum(author.profileId) ? [author.profileId] : undefined;
    const comments = await getCommentsByPostId(postId, undefined, false, authors);
    // Lens returns postReferences newest-first; pick the earliest self-reply as the thread continuation.
    const nextComment = comments.data
        .filter((comment) => !visited.has(comment.postId) && isSameProfile(comment.author, author))
        .reduce<Post | undefined>((earliest, candidate) => {
            if (!earliest) return candidate;
            const earliestTs = earliest.timestamp ?? Number.POSITIVE_INFINITY;
            const candidateTs = candidate.timestamp ?? Number.POSITIVE_INFINITY;
            return candidateTs < earliestTs ? candidate : earliest;
        }, undefined);

    if (!nextComment) return [];

    visited.add(nextComment.postId);
    const rest = await fetchThreadDescendants(nextComment.postId, author, maxDepth - 1, visited);
    return [nextComment, ...rest];
}

async function fetchLensThreadByPostId(postId: string, post?: Post): Promise<Post[]> {
    const currentPost = post ?? (await getLensPostById(postId));
    const visited = new Set<string>([currentPost.postId]);
    const ancestors = await fetchThreadAncestors(currentPost, MAX_POST_SIZE_PER_THREAD - 1, visited);
    const remainingDepth = MAX_POST_SIZE_PER_THREAD - 1 - ancestors.length;
    const descendants = await fetchThreadDescendants(currentPost.postId, currentPost.author, remainingDepth, visited);

    return [...ancestors, currentPost, ...descendants];
}

export const getLensThreadByPostId: typeof fetchLensThreadByPostId & MemoizedFunction = memoizeWithRedis(
    fetchLensThreadByPostId,
    {
        key: KeyType.GetLensThreadByPostId,
        resolver: (postId) => postId,
    },
);

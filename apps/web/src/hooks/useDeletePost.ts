import { MIN_POST_SIZE_PER_THREAD } from '@dimensiondev/constants/static';
import { PostType, type SocialSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import type { Pageable, PageIndicator } from '@dimensiondev/utils/pageable';
import { t } from '@lingui/core/macro';

import { queryClient } from '#/configs/queryClient.js';
import { usePathname } from '#/esm/navigation.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { isSamePost } from '#/helpers/isSamePost.js';
import { resolvePostDetailAllPosts } from '#/helpers/resolvePostDetailAllPosts.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useComeBack } from '#/hooks/useComeback.js';
import { checkFarcasterInvalidSignerKey } from '#/providers/farcaster/checkFarcasterInvalidSignerKey.js';
import { capturePostActionEvent } from '#/providers/telemetry/capturePostActionEvent.js';
import { checkTwitterAppCredentialError } from '#/providers/twitter/checkTwitterAppCredentialError.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function extractPostDetailId(pathname: string): string | null {
    if (!isRoutePathname(pathname, '/post')) return null;
    const rawId = pathname.replace(/\/$/, '').split('/')[3];
    if (!rawId) return null;

    try {
        return decodeURIComponent(rawId);
    } catch {
        return rawId;
    }
}

export function shouldNavBackAfterDeletePost(pathname: string, source: SocialSource, post: Post): boolean {
    if (post.type !== PostType.Post) return false;

    const detailId = extractPostDetailId(pathname);
    if (!detailId) return false;

    const detailPost = queryClient.getQueryData<Post>([source, 'post-detail', detailId]);
    const isCurrentDetailPost = detailPost
        ? isSamePost(detailPost, post)
        : detailId === post.postId || (!!post.slug && detailId === post.slug);
    if (!isCurrentDetailPost) return false;

    const thread = queryClient.getQueryData<Pageable<Post, PageIndicator | undefined>>([
        source,
        'post-thread',
        detailId,
    ]);
    const allPosts = resolvePostDetailAllPosts(detailPost ?? post, thread);
    return allPosts.length < MIN_POST_SIZE_PER_THREAD;
}

export function useDeletePost(source: SocialSource) {
    const pathname = usePathname();
    const navBack = useComeBack();

    return useAsyncFn(
        async (post: Post) => {
            try {
                const provider = resolveSocialMediaProvider(source);
                const result = await provider.deletePost(post.postId);
                if (!result) throw new Error(`Failed to delete post: ${post.postId}`);

                if (shouldNavBackAfterDeletePost(pathname, source, post)) {
                    navBack();
                }
                capturePostActionEvent('delete', post);
                enqueueSuccessMessage(t`Post was deleted`);
            } catch (error) {
                enqueueMessageFromError(error, t`Failed to delete post.`);
                checkFarcasterInvalidSignerKey(error);
                checkTwitterAppCredentialError(error);
                throw error;
            }
        },
        [source, pathname, navBack],
    );
}

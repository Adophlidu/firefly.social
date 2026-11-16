import { PostType, type SocialSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { t } from '@lingui/core/macro';

import { usePathname } from '#/esm/navigation.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { useComeBack } from '#/hooks/useComeback.js';
import { checkFarcasterInvalidSignerKey } from '#/providers/farcaster/checkFarcasterInvalidSignerKey.js';
import { capturePostActionEvent } from '#/providers/telemetry/capturePostActionEvent.js';
import { checkTwitterAppCredentialError } from '#/providers/twitter/checkTwitterAppCredentialError.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export function useDeletePost(source: SocialSource) {
    const pathname = usePathname();
    const navBack = useComeBack();

    return useAsyncFn(
        async (post: Post) => {
            try {
                const provider = resolveSocialMediaProvider(source);
                const result = await provider.deletePost(post.postId);
                if (!result) throw new Error(`Failed to delete post: ${post.postId}`);

                if (isRoutePathname(pathname, '/post') && post.type === PostType.Post) {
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

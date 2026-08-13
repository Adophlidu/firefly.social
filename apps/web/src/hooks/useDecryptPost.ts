import { ENABLED_DECRYPT_SOURCES } from '@dimensiondev/constants/computed';
import { NetworkType, Source } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { memoizePromise } from '@dimensiondev/utils/memoizePromise';
import { t } from '@lingui/core/macro';
import { useConnection } from 'wagmi';

import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const resolver = memoizePromise(
    async (post: Post) => {
        const provider = resolveSocialMediaProvider(post.source);
        return provider.decryptPost(post);
    },
    (post) => `${post.metadata.content?.content}-${post.source}-${post.postId}`,
);

export function useDecryptPost(post: Post) {
    const account = useConnection();

    return useAsyncFn(async () => {
        try {
            if (!ENABLED_DECRYPT_SOURCES.includes(post.source)) return null;

            if (post.source === Source.Lens && !account.address) {
                openWalletConnectModal({ networkType: NetworkType.Ethereum });
                return null;
            }

            const result = await resolver(post);
            if (result) {
                enqueueSuccessMessage(t`Post decrypted successfully!`);
            }

            return result;
        } catch (error) {
            const sourceName = resolveSourceName(post.source);
            if (error instanceof Error && error.name === 'CannotDecryptError') {
                enqueueWarningMessage(
                    t`You are not eligible to decrypt this post, try again with eligible ${sourceName} account.`,
                );
            } else {
                enqueueMessageFromError(error, t`Failed to decrypt post on ${sourceName}.`);
            }
            return null;
        }
    }, [account.address, post]);
}

import type { SocialSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { t } from '@lingui/core/macro';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import type { Profile, Provider } from '#/providers/types/SocialMedia.js';

export function useToggleBlockedProfile(source: SocialSource) {
    const isLogin = useIsLogin(source);

    return useAsyncFn(
        async (profile: Profile) => {
            if (!isLogin) {
                openLoginModalWithGuard({ source: profile.source });
                return false;
            }

            const sourceName = resolveSourceName(profile.source);
            try {
                const provider = resolveSocialMediaProvider(profile.source) as Provider;
                if (!provider.unblockProfile) return false;
                const result = await provider.unblockProfile(profile.profileId);
                if (result) enqueueSuccessMessage(t`Unblocked @${profile.handle} on ${sourceName}.`);
                return result;
            } catch (error) {
                enqueueMessageFromError(error, t`Failed to unblock @${profile.handle} on ${sourceName}.`);
                throw error;
            }
        },
        [isLogin],
    );
}

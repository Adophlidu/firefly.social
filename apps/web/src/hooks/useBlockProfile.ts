import type { SocialSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { t } from '@lingui/core/macro';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import type { Profile, Provider } from '#/providers/types/SocialMedia.js';

export function useBlockProfile(source: SocialSource) {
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
                if (!provider.blockProfile) return false;
                const result = await provider.blockProfile(profile.profileId);
                if (result) enqueueSuccessMessage(t`Blocked @${profile.handle} on ${sourceName}.`);
                return result;
            } catch (error) {
                enqueueMessageFromError(error, t`Failed to block @${profile.handle} on ${sourceName}.`);
                throw error;
            }
        },
        [isLogin],
    );
}

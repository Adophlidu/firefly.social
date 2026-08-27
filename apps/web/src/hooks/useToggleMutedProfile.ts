import type { SocialSource } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { t } from '@lingui/core/macro';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { setProfileActionStatus } from '#/decorators/setProfileActionStatus.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { isProfileMuted } from '#/hooks/useIsProfileMuted.js';
import { captureMuteEvent } from '#/providers/telemetry/captureMuteEvent.js';
import type { Profile, Provider } from '#/providers/types/SocialMedia.js';
import { EventId } from '#/providers/types/Telemetry.js';

/**
 * Mute and unmute a profile
 */
export function useToggleMutedProfile(source: SocialSource) {
    const isLogin = useIsLogin(source);

    return useAsyncFn(
        async (profile: Profile, overrideMuted?: boolean) => {
            if (!isLogin) {
                openLoginModalWithGuard({ source: profile.source });
                return false;
            }
            const muted = overrideMuted ?? isProfileMuted(profile);
            const sourceName = resolveSourceName(profile.source);
            let usesBlockAsMute = false;
            try {
                const provider = resolveSocialMediaProvider(profile.source) as Provider;
                usesBlockAsMute = Boolean(!provider.muteProfile && provider.blockProfile);
                const mute = provider.muteProfile ?? provider.blockProfile;
                const unmute = provider.unmuteProfile ?? provider.unblockProfile;
                if (!mute || !unmute) {
                    return false;
                }
                if (muted) {
                    const result = await unmute(profile.profileId);
                    if (usesBlockAsMute && result)
                        setProfileActionStatus(profile.source, profile.profileId, false, 'mute');
                    enqueueSuccessMessage(t`Unmuted @${profile.handle} on ${sourceName}.`);
                    captureMuteEvent(EventId.UNMUTE_SUCCESS, profile);
                    return result;
                } else {
                    const result = await mute(profile.profileId);
                    if (usesBlockAsMute && result)
                        setProfileActionStatus(profile.source, profile.profileId, true, 'mute');
                    enqueueSuccessMessage(t`Muted @${profile.handle} on ${sourceName}.`);
                    captureMuteEvent(EventId.MUTE_SUCCESS, profile);
                    return result;
                }
            } catch (error) {
                if (usesBlockAsMute) {
                    setProfileActionStatus(profile.source, profile.profileId, !muted, 'mute');
                }
                enqueueMessageFromError(
                    error,
                    muted
                        ? t`Failed to unmute @${profile.handle} on ${sourceName}.`
                        : t`Failed to mute @${profile.handle} on ${sourceName}.`,
                );
                throw error;
            }
        },
        [isLogin],
    );
}

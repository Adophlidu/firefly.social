import { type SocialSource, Source } from '@dimensiondev/enums';

import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import type { Provider } from '#/providers/types/SocialMedia.js';

export function supportsMuteProfile(source: SocialSource) {
    const provider = resolveSocialMediaProvider(source) as Provider;
    return (
        (typeof provider.muteProfile === 'function' && typeof provider.unmuteProfile === 'function') ||
        (source === Source.Farcaster &&
            typeof provider.blockProfile === 'function' &&
            typeof provider.unblockProfile === 'function')
    );
}

export function supportsBlockProfile(source: SocialSource) {
    const provider = resolveSocialMediaProvider(source) as Provider;
    return typeof provider.blockProfile === 'function' && typeof provider.unblockProfile === 'function';
}

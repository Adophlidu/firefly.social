import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { createMention, formatAndroidMentions } from '@dimensiondev/campaign/bridge/shareMentions';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';

import { fetchFriendMentionProfiles } from '#/app/wrapped-2026/services/friendProfiles.js';
import type { Friend } from '#/app/wrapped-2026/services/friends.js';

/**
 * Opens Firefly Compose with `text` (which carries `@handle` when there is a friend) and the share card:
 *  - firefly.social embed → the host's Compose gets the card as a data URL and the friend as a
 *    cross-at mention (`mentions` with every linked social profile from Firefly)
 *  - Firefly app → native Compose with the same cross-at mention, and the card as a PNG data URL
 *    in `imageUrls` (MX-19508); omit the field when the card could not be drawn
 *  - standalone browser → `false`: there is no Compose to open
 */
export async function composeWithFriend(friend: Friend | null, text: string, imageDataUrl: string | null) {
    const images = imageDataUrl ? { imageUrls: [imageDataUrl] } : {};

    if (nativeBridgeProvider.supported) {
        if (!friend) {
            await requestNativeBridge(SupportedMethod.COMPOSE, { text, ...images });
            return true;
        }
        const profiles = await fetchFriendMentionProfiles(friend);
        const mention = createMention(`@${friend.handle}`, profiles);
        await requestNativeBridge(SupportedMethod.COMPOSE, {
            text: getMobileDevice() === 'Android' ? formatAndroidMentions(text, [mention]) : text,
            mentions: [mention],
            ...images,
        });
        return true;
    }

    if (isEmbedded()) {
        if (!friend) {
            await iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, {
                text,
                ...images,
            });
            return true;
        }
        const profiles = await fetchFriendMentionProfiles(friend);
        await iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, {
            text,
            mentions: [{ content: `@${friend.handle}`, profiles }],
            ...images,
        });
        return true;
    }

    return false;
}

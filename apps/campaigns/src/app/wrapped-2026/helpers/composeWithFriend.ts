import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { createMention, formatAndroidMentions } from '@dimensiondev/campaign/bridge/shareMentions';
import type { FireflyPlatform } from '@dimensiondev/enums';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';

import type { Friend } from '#/app/wrapped-2026/services/friends.js';

/**
 * Opens Firefly Compose with `text` (which carries `@handle` when there is a friend) and the share card:
 *  - firefly.social embed → the host's Compose gets the card as a data URL and uploads it; the
 *    host binds only official handles, so the friend's `@handle` stays text (a real mention on X)
 *  - Firefly app → native Compose with the friend bound as a mention, and the card as a PNG data
 *    URL in `imageUrls` (MX-19508); omit the field when the card could not be drawn
 *  - standalone browser → `false`: there is no Compose to open
 */
export async function composeWithFriend(friend: Friend | null, text: string, imageDataUrl: string | null) {
    const images = imageDataUrl ? { imageUrls: [imageDataUrl] } : {};

    if (nativeBridgeProvider.supported) {
        if (!friend) {
            await requestNativeBridge(SupportedMethod.COMPOSE, { text, ...images });
            return true;
        }
        const mention = createMention(`@${friend.handle}`, [
            {
                platform_id: friend.id,
                platform: friend.platform as FireflyPlatform,
                handle: friend.handle,
                name: friend.name,
                hit: true,
                score: 0,
            },
        ]);
        await requestNativeBridge(SupportedMethod.COMPOSE, {
            text: getMobileDevice() === 'Android' ? formatAndroidMentions(text, [mention]) : text,
            mentions: [mention],
            ...images,
        });
        return true;
    }

    if (isEmbedded()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, {
            text,
            ...images,
        });
        return true;
    }

    return false;
}

import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { createMention, formatAndroidMentions } from '@dimensiondev/campaign/bridge/shareMentions';
import {
    FIREFLY_BSKY_PROFILE,
    FIREFLY_FARCASTER_PROFILE,
    FIREFLY_LENS_PROFILE,
    FIREFLY_TWITTER_PROFILE,
} from '@dimensiondev/constants/mentions';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';

import { CS2_EVENT_ACTIVITY_URL } from '#/app/cs2/constants/cs2Config.js';

const FIREFLY_MENTION_CONTENT = '@Firefly';

/** English on purpose: the post cross-posts to every signed-in platform. */
const SHARE_TEXT = `I just joined the ${FIREFLY_MENTION_CONTENT} Esports Cup for PGL CS2 Major Singapore 2026! Predict every match, win every day with $3,250 in daily pools & PnL prizes up for grabs. 🏆🔥 ${CS2_EVENT_ACTIVITY_URL}`;

const SHARE_MENTIONS = [
    createMention(FIREFLY_MENTION_CONTENT, [
        FIREFLY_TWITTER_PROFILE,
        FIREFLY_FARCASTER_PROFILE,
        FIREFLY_LENS_PROFILE,
        FIREFLY_BSKY_PROFILE,
    ]),
];

/** Opens the Firefly composer with the share copy, @Firefly as a cross-platform mention. */
export async function openShareCompose(): Promise<void> {
    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.COMPOSE, {
            text: getMobileDevice() === 'Android' ? formatAndroidMentions(SHARE_TEXT, SHARE_MENTIONS) : SHARE_TEXT,
            activity: CS2_EVENT_ACTIVITY_URL,
            mentions: SHARE_MENTIONS,
        });
        return;
    }

    if (iframeBridgeProvider.supported) {
        await iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, { text: SHARE_TEXT });
        return;
    }

    throw new Error('BRIDGE_NOT_SUPPORTED');
}

import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import {
    FIREFLY_BSKY_PROFILE,
    FIREFLY_FARCASTER_PROFILE,
    FIREFLY_LENS_PROFILE,
    FIREFLY_TWITTER_PROFILE,
    type OfficialProfile,
} from '@dimensiondev/constants/mentions';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { type Mention, type MentionProfile, nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { getMobileDevice } from '@dimensiondev/utils/getMobileDevice';

import { CS2_EVENT_ACTIVITY_URL } from '#/constants/cs2Config.js';

const FIREFLY_MENTION_CONTENT = '@Firefly';

/** English on purpose: the post cross-posts to every signed-in platform. */
const SHARE_TEXT = `I just joined the ${FIREFLY_MENTION_CONTENT} Esports Cup for PGL CS2 Major Singapore 2026! Predict every match, win every day with $3,250 in daily pools & PnL prizes up for grabs. 🏆🔥 ${CS2_EVENT_ACTIVITY_URL}`;

/** The iOS host reads `account_id` as the user id; both hosts expect `namespace` to be the platform. */
function toNativeProfile(profile: OfficialProfile): MentionProfile {
    return { ...profile, account_id: profile.platform_id, namespace: profile.platform };
}

const SHARE_MENTIONS: Mention[] = [
    {
        content: FIREFLY_MENTION_CONTENT,
        profiles: [FIREFLY_TWITTER_PROFILE, FIREFLY_FARCASTER_PROFILE, FIREFLY_LENS_PROFILE, FIREFLY_BSKY_PROFILE].map(
            toNativeProfile,
        ),
    },
];

/**
 * Android's compose only binds a mention written as `@name`, two NBSP, U+2060 and the
 * platform count, two NBSP; older builds do not rewrite a plain `@name` into it.
 */
function formatAndroidMentions(text: string, mentions: Mention[]): string {
    return mentions.reduce(
        (result, { content, profiles }) => result.replaceAll(content, `${content}  ⁠${profiles.length}  `),
        text,
    );
}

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

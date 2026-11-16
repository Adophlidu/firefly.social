import { Source } from '@dimensiondev/enums';

import { WORLDCUP_2026_GROUP } from '#/constants/channel.js';
import { openComposeModal } from '#/controllers/openComposeModal.js';
import { buildOrbComposePayload, type Lpt1PositionInput } from '#/helpers/lpt1.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export interface OpenOrbCommentComposeOptions {
    /** Event slug = the detail-page route param `[id]` (a valid LPT-1 direct item key). */
    eventSlug: string;
    /** The author's position in the event, if any (emits position signal + data tags + attributes). */
    position?: Lpt1PositionInput;
}

/**
 * Open the compose modal for a generic Orb comment surface — perps, token, or
 * any future family. The comment ALWAYS publishes as the Firefly Social
 * Account (`postToFireflyLens`, dispatched from crossPost.ts on
 * `useFireflyLensAccount`); Lens is the preselected share source. No channel
 * by default: a plain public root post discoverable via its metadata tags.
 */
export function openCommentCompose({
    lpt1Tags,
    lpt1Attributes,
    channel,
}: {
    lpt1Tags: string[];
    lpt1Attributes?: MetadataAttribute[];
    channel?: Channel | null;
}) {
    return openComposeModal({
        source: [Source.Lens],
        channel: channel ?? null,
        lockThread: true,
        useFireflyLensAccount: true,
        lpt1Tags,
        lpt1Attributes,
    });
}

/**
 * Open the compose modal pre-filled to publish a Polymarket event Orb (legacy
 * `lpt1/*`) comment, built by `buildOrbComposePayload` (shared with the reply
 * path in `OrbCommentCell` so a root comment and a reply can't drift). Every
 * event publishes into the WorldCup2026 Lens group (unchanged pre-LTP-1
 * behaviour); the World Cup interop tags stay FIFA-only (`fifwc*`).
 */
export function openOrbCommentCompose({ eventSlug, position }: OpenOrbCommentComposeOptions) {
    return openCommentCompose({
        ...buildOrbComposePayload({ eventSlug, position }),
        channel: WORLDCUP_2026_GROUP,
    });
}

import { Source } from '@dimensiondev/enums';

import { openComposeModal } from '#/controllers/openComposeModal.js';
import type { Lpt1PositionInput } from '#/helpers/lpt1.js';
import { buildPolymarketEventCommentPayload, type Ltp1PolymarketEventInput } from '#/helpers/ltp1Producers.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export interface OpenOrbCommentComposeOptions {
    /** Event slug = the detail-page route param `[id]` (a valid LPT-1 direct item key). */
    eventSlug: string;
    /** The author's position in the event, if any (emits position signal + data tags + attributes). */
    position?: Lpt1PositionInput;
    /** The event's LTP-1 identity; null when it has no canonical Polymarket event id (legacy tags only). */
    event?: Ltp1PolymarketEventInput | null;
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
 * Open the compose modal pre-filled to publish a Polymarket event comment: an
 * LTP-1 `polymarket-market` post that also carries the legacy `lpt1/*` tags
 * (`buildPolymarketEventCommentPayload`; the legacy half is shared with the
 * reply path in `OrbCommentCell` so a root comment and a reply can't drift). No
 * channel is passed, so the composer defaults to #Home, which publish drops
 * (`resolveValidChannel` in postToFireflyLens) into a plain public root post —
 * the same as perps/token comments; the World Cup interop tags stay FIFA-only
 * (`fifwc*`).
 */
export async function openOrbCommentCompose({ eventSlug, position, event }: OpenOrbCommentComposeOptions) {
    return openCommentCompose(await buildPolymarketEventCommentPayload({ eventSlug, event, position }));
}

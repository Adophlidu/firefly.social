import { Source } from '@dimensiondev/enums';

import { openComposeModal } from '#/controllers/openComposeModal.js';
import type { Lpt1PositionInput } from '#/helpers/lpt1.js';
import type { Ltp1PolymarketEventInput } from '#/helpers/ltp1/producers/polymarket.js';
import { buildPolymarketEventTakePayload } from '#/helpers/takes/takePayloads.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import type { MetadataAttribute } from '#/providers/lens/metadata/Base.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export interface OpenPolymarketEventTakeComposeOptions {
    /** Event slug = the detail-page route param `[id]` (a valid LPT-1 direct item key). */
    eventSlug: string;
    /** The author's position in the event, if any (emits position signal + data tags + attributes). */
    position?: Lpt1PositionInput;
    /** The event's LTP-1 identity; null when it has no canonical Polymarket event id (legacy tags only). */
    event?: Ltp1PolymarketEventInput | null;
}

/** The compose payload of a Take; see `openTakeCompose`. */
export function buildTakeComposeProps({
    takeTags,
    takeAttributes,
    channel,
}: {
    takeTags: string[];
    takeAttributes?: MetadataAttribute[];
    channel?: Channel | null;
}): ComposeModalOpenProps {
    return {
        source: [Source.Lens],
        channel: channel ?? null,
        lockThread: true,
        useFireflyLensAccount: true,
        composeKind: 'take',
        takeTags,
        takeAttributes,
    };
}

/**
 * Open the compose modal for a Take — perps, token, a trade, or any future
 * family. The Take ALWAYS publishes as the Firefly Social
 * Account (`postToFireflyLens`, dispatched from crossPost.ts on
 * `useFireflyLensAccount`); Lens is the preselected share source. No channel
 * by default: a plain public root post discoverable via its metadata tags.
 */
export function openTakeCompose(payload: Parameters<typeof buildTakeComposeProps>[0]) {
    return openComposeModal(buildTakeComposeProps(payload));
}

/**
 * The compose payload of a Polymarket event Take: an
 * LTP-1 `polymarket-market` post that also carries the legacy `lpt1/*` tags
 * (`buildPolymarketEventTakePayload`; the legacy half is shared with the
 * reply payload in `PredictionEventTakes` so a Take and a reply can't drift). No
 * channel is passed, so the composer defaults to #Home, which publish drops
 * (`resolveValidChannel` in postToFireflyLens) into a plain public root post —
 * the same as perps/token Takes; the World Cup interop tags stay FIFA-only
 * (`fifwc*`).
 */
export function buildPolymarketEventTakeComposeProps({
    eventSlug,
    position,
    event,
}: OpenPolymarketEventTakeComposeOptions) {
    return buildTakeComposeProps(buildPolymarketEventTakePayload({ eventSlug, event, position }));
}

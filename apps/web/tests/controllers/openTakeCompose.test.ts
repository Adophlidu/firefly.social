import { Source } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { buildPolymarketEventTakeComposeProps } from '#/controllers/openTakeCompose.js';
import { buildOrbComposePayload, WORLD_CUP_TAG } from '#/helpers/lpt1.js';
import { buildPolymarketEventTakePayload } from '#/helpers/takes/takePayloads.js';

describe('buildPolymarketEventTakeComposeProps', () => {
    test('a non-FIFA event comment targets #Home (channel: null), not the worldcup group', () => {
        const eventSlug = 'jensen-huang-rejoins-nvidia-byptptpt';

        const props = buildPolymarketEventTakeComposeProps({ eventSlug });

        expect(props).toEqual({
            source: [Source.Lens],
            channel: null,
            lockThread: true,
            useFireflyLensAccount: true,
            composeKind: 'take',
            takeTags: buildOrbComposePayload({ eventSlug }).takeTags,
            takeAttributes: undefined,
        });
        expect(props.takeTags).not.toContain(WORLD_CUP_TAG);
    });

    test('a FIFA event still emits the worldcup interop tag (tag-based discovery) while defaulting to #Home', () => {
        const eventSlug = 'fifwc-arg-egy-2026-07-07';

        const props = buildPolymarketEventTakeComposeProps({ eventSlug });

        expect(props.channel).toBe(null);
        expect(props.takeTags).toEqual(buildOrbComposePayload({ eventSlug }).takeTags);
        expect(props.takeTags).toContain(WORLD_CUP_TAG);
    });

    test('with the event identity it publishes the LTP-1 polymarket-market post plus the legacy tags', () => {
        const eventSlug = 'fifwc-arg-egy-2026-07-07';
        const event = {
            eventId: '31552',
            slug: eventSlug,
            title: 'Argentina vs Egypt',
            icon: '',
            version: 'v1',
            gameId: '',
        };

        const props = buildPolymarketEventTakeComposeProps({ eventSlug, event });

        expect(props.takeTags).toEqual(buildPolymarketEventTakePayload({ eventSlug, event }).takeTags);
        expect(props.takeTags).toContain('ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr');
        expect(props.takeTags).toContain('lpt1/item/fifwc-arg-egy-2026-07-07');
        expect(props.takeAttributes?.map((attribute) => attribute.key)).toEqual(['ltp1.context']);
    });
});

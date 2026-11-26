import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { openComposeModal } = vi.hoisted(() => ({ openComposeModal: vi.fn() }));

vi.mock('#/controllers/openComposeModal.js', () => ({ openComposeModal }));

import { openPolymarketEventTakeCompose } from '#/controllers/openTakeCompose.js';
import { buildOrbComposePayload, WORLD_CUP_TAG } from '#/helpers/lpt1.js';
import { buildPolymarketEventTakePayload } from '#/helpers/takes/takePayloads.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';

function lastProps(): ComposeModalOpenProps {
    const call = openComposeModal.mock.calls.at(-1);
    if (!call) throw new Error('openComposeModal was not called');
    return call[0] as ComposeModalOpenProps;
}

beforeEach(() => {
    openComposeModal.mockClear();
});

describe('openPolymarketEventTakeCompose', () => {
    test('a non-FIFA event comment opens the composer on #Home (channel: null), not the worldcup group', async () => {
        const eventSlug = 'jensen-huang-rejoins-nvidia-byptptpt';

        await openPolymarketEventTakeCompose({ eventSlug });

        expect(openComposeModal).toHaveBeenCalledOnce();
        expect(openComposeModal).toHaveBeenCalledWith({
            source: [Source.Lens],
            channel: null,
            lockThread: true,
            useFireflyLensAccount: true,
            composeKind: 'take',
            takeTags: buildOrbComposePayload({ eventSlug }).takeTags,
            takeAttributes: undefined,
        });
        expect(lastProps().takeTags).not.toContain(WORLD_CUP_TAG);
    });

    test('a FIFA event still emits the worldcup interop tag (tag-based discovery) while defaulting to #Home', async () => {
        const eventSlug = 'fifwc-arg-egy-2026-07-07';

        await openPolymarketEventTakeCompose({ eventSlug });

        expect(openComposeModal).toHaveBeenCalledOnce();
        const props = lastProps();
        expect(props.channel).toBe(null);
        expect(props.takeTags).toEqual(buildOrbComposePayload({ eventSlug }).takeTags);
        expect(props.takeTags).toContain(WORLD_CUP_TAG);
    });

    test('with the event identity it publishes the LTP-1 polymarket-market post plus the legacy tags', async () => {
        const eventSlug = 'fifwc-arg-egy-2026-07-07';
        const event = {
            eventId: '31552',
            slug: eventSlug,
            title: 'Argentina vs Egypt',
            icon: '',
            version: 'v1',
            gameId: '',
        };

        await openPolymarketEventTakeCompose({ eventSlug, event });

        const props = lastProps();
        expect(props.takeTags).toEqual((await buildPolymarketEventTakePayload({ eventSlug, event })).takeTags);
        expect(props.takeTags).toContain('ltp1/entity/gbqlsexqzmehmy3fjmjzvb6k5vorv6kr');
        expect(props.takeTags).toContain('lpt1/item/fifwc-arg-egy-2026-07-07');
        expect(props.takeAttributes?.map((attribute) => attribute.key)).toEqual(['ltp1.context']);
    });
});

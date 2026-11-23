import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { openComposeModal } = vi.hoisted(() => ({ openComposeModal: vi.fn() }));

vi.mock('#/controllers/openComposeModal.js', () => ({ openComposeModal }));

import { openOrbCommentCompose } from '#/controllers/openOrbCommentCompose.js';
import { buildOrbComposePayload, WORLD_CUP_TAG } from '#/helpers/lpt1.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';

function lastProps(): ComposeModalOpenProps {
    const call = openComposeModal.mock.calls.at(-1);
    if (!call) throw new Error('openComposeModal was not called');
    return call[0] as ComposeModalOpenProps;
}

beforeEach(() => {
    openComposeModal.mockClear();
});

describe('openOrbCommentCompose', () => {
    test('a non-FIFA event comment opens the composer on #Home (channel: null), not the worldcup group', () => {
        const eventSlug = 'jensen-huang-rejoins-nvidia-byptptpt';

        openOrbCommentCompose({ eventSlug });

        expect(openComposeModal).toHaveBeenCalledOnce();
        expect(openComposeModal).toHaveBeenCalledWith({
            source: [Source.Lens],
            channel: null,
            lockThread: true,
            useFireflyLensAccount: true,
            lpt1Tags: buildOrbComposePayload({ eventSlug }).lpt1Tags,
            lpt1Attributes: undefined,
        });
        expect(lastProps().lpt1Tags).not.toContain(WORLD_CUP_TAG);
    });

    test('a FIFA event still emits the worldcup interop tag (tag-based discovery) while defaulting to #Home', () => {
        const eventSlug = 'fifwc-arg-egy-2026-07-07';

        openOrbCommentCompose({ eventSlug });

        expect(openComposeModal).toHaveBeenCalledOnce();
        const props = lastProps();
        expect(props.channel).toBe(null);
        expect(props.lpt1Tags).toEqual(buildOrbComposePayload({ eventSlug }).lpt1Tags);
        expect(props.lpt1Tags).toContain(WORLD_CUP_TAG);
    });
});

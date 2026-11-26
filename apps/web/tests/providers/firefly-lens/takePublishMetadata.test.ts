import { Source } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { ComposeType } from '#/types/compose.js';

const opened = vi.hoisted(() => ({ props: [] as ComposeModalOpenProps[] }));
const uploaded = vi.hoisted(() => ({ metadata: [] as unknown[] }));

vi.mock('#/controllers/openComposeModal.js', () => ({
    openComposeModal: (props: ComposeModalOpenProps) => {
        opened.props.push(props);
    },
}));
vi.mock('#/providers/firefly-lens/fetchFireflyLensSession.js', () => ({
    fetchFireflyLensSession: async () => ({ token: 'token', profileId: '0xauthor' }),
}));
vi.mock('#/providers/firefly-lens/SessionHolder.js', () => ({
    fireflyLensSessionHolder: { session: { token: 'token' }, resumeSession: vi.fn() },
}));
vi.mock('#/providers/base/assertLoggedIn.js', () => ({ assertLoggedIn: () => undefined }));
vi.mock('#/helpers/detectMentions.js', () => ({ detectMentionsForLens: async (chars: unknown) => chars }));
vi.mock('#/helpers/getUserLocale.js', () => ({ getUserLocale: () => 'en' }));
vi.mock('#/providers/lens/getLensProfileById.js', () => ({ getLensProfileById: async () => ({ handle: 'alice' }) }));
vi.mock('#/providers/lens/Grove.js', () => ({
    GroveStorageProvider: {
        uploadJson: async (metadata: unknown) => {
            uploaded.metadata.push(metadata);
            return { uri: 'lens://content' };
        },
    },
}));
vi.mock('#/providers/firefly-lens/publishFireflyLensPost.js', () => ({
    publishFireflyLensPost: async () => ({ postId: 'published' }),
}));
vi.mock('#/providers/firefly-lens/commentFireflyLensPost.js', () => ({
    commentFireflyLensPost: async () => ({ postId: 'reply' }),
}));
vi.mock('#/providers/firefly-lens/ensureFireflyLensGroupMembership.js', () => ({
    ensureFireflyLensGroupMembership: vi.fn(),
}));
// Drive the provider's own compose / reply callbacks without the upload and thread bookkeeping.
vi.mock('#/services/createPostTo.js', () => ({
    createPostTo:
        (_source: unknown, options: Record<ComposeType, (images: never[], videos: never[]) => Promise<unknown>>) =>
        (type: ComposeType) =>
            options[type]([], []),
}));

const { openTakeCompose, openPolymarketEventTakeCompose } = await import('#/controllers/openTakeCompose.js');
const { buildTakeReplyOptions, TAKE_REPLY_COMPOSE_OPTIONS } = await import('#/components/Takes/takeActions.js');
const { buildOrbComposePayload } = await import('#/helpers/lpt1.js');
const { buildLtp1PerpsTakePayload, buildLtp1TokenTakePayload } = await import('#/helpers/takes/takePayloads.js');
const { ltp1PerpsEntityTag } = await import('#/helpers/ltp1/producers/perps.js');
const { resolveLtp1TokenAsset } = await import('#/helpers/ltp1/assets.js');
const { postToFireflyLens } = await import('#/providers/firefly-lens/postToFireflyLens.js');
const { useComposeStateStore } = await import('#/store/useComposeStore.js');

const PARENT = { postId: '0xparent', source: Source.Lens } as Post;

/** Apply the open props to the compose store the way `ComposeModal`'s `onOpen` does, then publish. */
async function publish(type: ComposeType, props: ComposeModalOpenProps) {
    const store = useComposeStateStore.getState();
    store.clear();
    store.updateType(type);
    if (props.post) store.updateParentPost(Source.Lens, props.post);
    store.updateUseFireflyLensAccount(props.useFireflyLensAccount ?? false);
    if (props.takeTags) store.updateTakeTags(props.takeTags);
    if (props.takeAttributes) store.updateTakeAttributes(props.takeAttributes);
    store.updateChars('My take');
    const compositePost = useComposeStateStore.getState().posts[0];
    uploaded.metadata = [];
    await postToFireflyLens({ type, compositePost });
    expect(uploaded.metadata).toHaveLength(1);
    // The metadata id is a random UUID per publish.
    const json = JSON.stringify(
        {
            ...(uploaded.metadata[0] as { lens: object }),
            lens: { ...(uploaded.metadata[0] as { lens: object }).lens, id: 'id' },
        },
        null,
        4,
    );
    // Prettier ends the fixture files with a newline.
    return `${json}\n`;
}

function lastOpened() {
    return opened.props[opened.props.length - 1];
}

const perpsPosition = { schema: 1, kind: 'perps', coin: 'BTC', leverage: 40, side: 'long', usdValue: 50000 } as const;
const tokenPosition = { schema: 1, kind: 'token', symbol: 'PEPE', amount: 12.5, usdValue: 0.05 } as const;
const PREDICTION_POSITION = {
    conditionId: '0xcondition',
    outcome: 'Argentina',
    outcomeIndex: 0,
    shares: 2.8169,
    price: 0.3549,
};
const PEPE_ADDRESS = '0x6982508145454ce325ddbe47a25d4ec3d2311933';

describe('the Lens metadata a Take publishes', () => {
    beforeEach(() => {
        opened.props = [];
    });

    test('a prediction-event Take (LTP-1 + legacy lpt1 tags)', async () => {
        await openPolymarketEventTakeCompose({
            eventSlug: 'fifwc-arg-egy-2026-07-07',
            event: {
                eventId: '12345',
                slug: 'fifwc-arg-egy-2026-07-07',
                title: 'Argentina vs. Egypt',
                icon: 'https://example.com/icon.png',
                version: 'v1',
                gameId: '',
            },
            position: { ...PREDICTION_POSITION, marketId: '0xmarket' },
        });
        await expect(await publish('compose', lastOpened())).toMatchFileSnapshot(
            './__fixtures__/take-prediction-event.json',
        );
    });

    test('a perps-market Take', async () => {
        const entityTag = await ltp1PerpsEntityTag(0);
        openTakeCompose({
            ...buildLtp1PerpsTakePayload({ coin: 'BTC', assetIndex: 0, position: perpsPosition, entityTag }),
            channel: null,
        });
        await expect(await publish('compose', lastOpened())).toMatchFileSnapshot('./__fixtures__/take-perps.json');
    });

    test('a token Take', async () => {
        const asset = resolveLtp1TokenAsset({
            token: {
                id: 'pepe',
                name: 'Pepe',
                symbol: 'PEPE',
                chainId: 1,
                address: PEPE_ADDRESS,
                platform_info: [
                    { chain_name: 'ethereum', token_address: PEPE_ADDRESS, decimals: 18, swap: 1, chain_id: 1 },
                ],
            },
        } as never)!;
        openTakeCompose({
            ...(await buildLtp1TokenTakePayload({ asset, position: tokenPosition })),
            channel: null,
        });
        await expect(await publish('compose', lastOpened())).toMatchFileSnapshot('./__fixtures__/take-token.json');
    });

    test('a Take reply from the post detail page', async () => {
        const props = { type: 'reply', post: PARENT, ...TAKE_REPLY_COMPOSE_OPTIONS } as ComposeModalOpenProps;
        await expect(await publish('reply', props)).toMatchFileSnapshot('./__fixtures__/take-reply.json');
    });

    test('a Take reply on the perps tab carries the replier position', async () => {
        const props = {
            type: 'reply',
            post: PARENT,
            ...buildTakeReplyOptions(perpsPosition),
        } as ComposeModalOpenProps;
        await expect(await publish('reply', props)).toMatchFileSnapshot('./__fixtures__/take-reply-perps.json');
    });

    test('a Take reply on the prediction tab carries the legacy position block', async () => {
        const props = {
            type: 'reply',
            post: PARENT,
            ...buildTakeReplyOptions(),
            ...buildOrbComposePayload({
                eventSlug: 'fifwc-arg-egy-2026-07-07',
                position: PREDICTION_POSITION,
                scope: 'reply',
            }),
        } as ComposeModalOpenProps;
        await expect(await publish('reply', props)).toMatchFileSnapshot('./__fixtures__/take-reply-prediction.json');
    });
});

// @vitest-environment jsdom

import { MetadataAttributeType, Source } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import { AnchorLink } from '@tests/fixtures/components.js';
import { LTP1_SPEC_EXAMPLES } from '@tests/fixtures/ltp1SpecExamples.js';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    flags: { takes: true },
    singlePostProps: [] as Array<Record<string, unknown>>,
    fireflyLogin: false,
    lensProfile: null as null | { profileId: string; pfp: string },
    useCommentPost: vi.fn(),
}));

vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: mocks.flags }));
vi.mock('#/components/Posts/SinglePost.js', () => ({
    SinglePost: (props: Record<string, unknown>) => {
        mocks.singlePostProps.push(props);
        return (
            <div data-testid="single-post">
                {(props.presentation as { headerBadge?: ReactNode } | undefined)?.headerBadge}
                {props.bodyFooter as ReactNode}
            </div>
        );
    },
}));
vi.mock('#/components/Posts/LegacyCommentBodyFooter.js', () => ({ LegacyCommentBodyFooter: () => <i>orb-footer</i> }));
vi.mock('#/components/Takes/TakeAuthorBadge.js', () => ({ TakeAuthorBadge: () => <i>take-badge</i> }));
// jsdom has no matchMedia; the quoted card's indent follows the phone breakpoint.
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useIsMedium: () => false }));
vi.mock('#/components/Takes/TakeQuotedCard.js', () => ({
    TakeQuotedCard: ({ context }: { context: { type: string } }) => <i>{`card:${context.type}`}</i>,
}));

vi.mock('#/components/Actions/Comment.js', () => ({
    Comment: ({ commentComposeOptions }: { commentComposeOptions?: unknown }) => (
        <button data-options={JSON.stringify(commentComposeOptions ?? null)}>comment</button>
    ),
}));
vi.mock('#/components/Compose/InlineCompose.js', () => ({ InlineCompose: () => <i>inline-compose</i> }));
vi.mock('#/components/Actions/Mirror.js', () => ({ Mirror: () => <button>mirror</button> }));
vi.mock('#/components/Actions/Collect.js', () => ({ Collect: () => <button>collect</button> }));
vi.mock('#/components/Actions/Like.js', () => ({ Like: () => <button>like</button> }));
vi.mock('#/components/Actions/PostBookmark.js', () => ({ PostBookmark: () => <button>bookmark</button> }));
vi.mock('#/components/Actions/Share.js', () => ({ Share: () => <button>share</button> }));
vi.mock('#/components/Tips/index.js', () => ({ Tips: () => <button>tips</button> }));
vi.mock('#/hooks/useDetailPostForActions.js', () => ({ useDetailPostForActions: () => ({ data: undefined }) }));
vi.mock('#/hooks/useFireflyIdentity.js', () => ({ useFireflyIdentity: () => ({ id: 'firefly-1' }) }));

vi.mock('@dimensiondev/ui/Avatar', () => ({ Avatar: ({ src }: { src?: string }) => <img alt="" src={src} /> }));
vi.mock('#/hooks/useCurrentProfile.js', () => ({ useCurrentProfile: () => mocks.lensProfile }));
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => mocks.fireflyLogin }));
vi.mock('#/hooks/useFireflyAccountAvatar.js', () => ({ useFireflyAccountAvatar: () => 'https://firefly/avatar.png' }));
vi.mock('#/hooks/useCommentPost.js', () => ({ useCommentPost: mocks.useCommentPost }));

vi.mock('#/esm/navigation.js', () => ({ usePathname: () => '/post/lens/take-1' }));
vi.mock('#/hooks/useLocale.js', () => ({ useLocale: () => 'en' }));
vi.mock('#/components/Link.js', () => ({ Link: AnchorLink }));
vi.mock('#/components/Posts/ChannelAnchor.js', () => ({ ChannelAnchor: () => null }));
vi.mock('@lingui/react/macro', () => ({
    Trans: ({ children }: { children?: ReactNode }) => children,
    Plural: ({ value, one, other }: { value: number; one: string; other: string }) => (value === 1 ? one : other),
}));
vi.mock('#/components/Actions/PostPublishPlatform.js', () => ({ PostPublishPlatform: () => 'Posted via Firefly' }));

import { PostActionsWithGrid } from '#/components/Actions/PostActionsWithGrid.js';
import { PostStatistics } from '#/components/Actions/PostStatistics.js';
import { QuickReply } from '#/components/Actions/QuickReply.js';
import { PostDetailPost } from '#/components/Posts/PostDetailPost.js';
import { TAKE_ACTIONS_MASK, TAKE_REPLY_COMPOSE_OPTIONS } from '#/components/Takes/takeActions.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1/protocol.js';
import { readTakeDetailContext } from '#/helpers/takes/take.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const FIREFLY_APP = '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE';

function lensPost(envelope: unknown | null, app = FIREFLY_APP): Post {
    return {
        source: Source.Lens,
        postId: 'take-1',
        canAct: true,
        author: { handle: 'alice', profileId: 'alice', source: Source.Lens },
        sendFrom: { displayName: 'Firefly', name: 'Firefly', id: app },
        metadata: {
            content: { content: 'Long BTC' },
            attributes: envelope
                ? [
                      {
                          key: LTP1_CONTEXT_ATTRIBUTE_KEY,
                          type: MetadataAttributeType.JSON,
                          value: JSON.stringify(envelope),
                      },
                  ]
                : [],
        },
        stats: { comments: 2, reactions: 3, mirrors: 1, quotes: 0 },
    } as unknown as Post;
}

const take = lensPost(LTP1_SPEC_EXAMPLES.s8_9_8.envelope);

/** The detail page parses the context once and hands it to `PostDetailPost`. */
function renderDetailPost(post: Post) {
    return render(<PostDetailPost post={post} takeContext={readTakeDetailContext(post, mocks.flags.takes)} />);
}

beforeEach(() => {
    mocks.flags.takes = true;
    mocks.singlePostProps.length = 0;
    mocks.fireflyLogin = false;
    mocks.lensProfile = null;
    mocks.useCommentPost.mockReset();
    mocks.useCommentPost.mockReturnValue({ visuallyDisabled: false, onComment: vi.fn() });
});
afterEach(cleanup);

describe('PostDetailPost', () => {
    test('a Take renders the Take cell layout: badge slot, card, indented body, header time', () => {
        renderDetailPost(take);
        expect(screen.getByText('take-badge')).toBeTruthy();
        expect(screen.getByTestId('take-quoted-card').textContent).toBe('card:hyperliquid-perp-trade');
        expect(screen.queryByText('orb-footer')).toBeNull();
        expect(mocks.singlePostProps[0]).toMatchObject({
            isDetail: true,
            presentation: {
                indentDetailBody: true,
                showHeaderDate: true,
                hideHeaderHandle: true,
                hideMoreMenu: true,
                hideNonFireflySourceIcon: true,
            },
        });
    });

    test('with the Takes switch off, a Take falls back to the normal Lens post', () => {
        mocks.flags.takes = false;
        renderDetailPost(take);
        expect(screen.queryByText('take-badge')).toBeNull();
        expect(screen.getByText('orb-footer')).toBeTruthy();
        expect(mocks.singlePostProps[0].presentation).toBeUndefined();
    });

    test('a Lens post without a context (e.g. a reply to a Take) is a normal post', () => {
        renderDetailPost(lensPost(null));
        expect(screen.queryByText('take-badge')).toBeNull();
        expect(screen.getByText('orb-footer')).toBeTruthy();
    });
});

describe('PostActionsWithGrid', () => {
    test('the Take mask keeps exactly Comment, Like, Tips and Share, in that order', () => {
        render(
            <PostActionsWithGrid
                post={take}
                isDetail
                actionsMask={TAKE_ACTIONS_MASK}
                commentComposeOptions={TAKE_REPLY_COMPOSE_OPTIONS}
            />,
        );
        expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
            'comment',
            'like',
            'tips',
            'share',
        ]);
        expect(JSON.parse(screen.getByText('comment').dataset.options!)).toEqual(TAKE_REPLY_COMPOSE_OPTIONS);
    });

    test('without a mask every Lens action stays', () => {
        render(<PostActionsWithGrid post={take} isDetail />);
        expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
            'comment',
            'mirror',
            'collect',
            'like',
            'tips',
            'bookmark',
            'share',
        ]);
    });
});

describe('QuickReply', () => {
    test('a Take reply needs only a Firefly login and shows the Firefly avatar', () => {
        mocks.fireflyLogin = true;
        const { container } = render(
            <QuickReply source={Source.Lens} post={take} commentComposeOptions={TAKE_REPLY_COMPOSE_OPTIONS} />,
        );
        expect(screen.getByText('Post your reply')).toBeTruthy();
        expect(container.querySelector('img')?.getAttribute('src')).toBe('https://firefly/avatar.png');
        expect(mocks.useCommentPost).toHaveBeenLastCalledWith(take, false, TAKE_REPLY_COMPOSE_OPTIONS);
    });

    test('a Take reply is hidden when signed out of Firefly', () => {
        mocks.lensProfile = { profileId: 'alice', pfp: 'lens.png' };
        const { container } = render(
            <QuickReply source={Source.Lens} post={take} commentComposeOptions={TAKE_REPLY_COMPOSE_OPTIONS} />,
        );
        expect(container.textContent).toBe('');
    });

    test('a normal reply still needs the Lens profile', () => {
        mocks.fireflyLogin = true;
        const { container } = render(<QuickReply source={Source.Lens} post={take} />);
        expect(container.textContent).toBe('');
        cleanup();
        mocks.lensProfile = { profileId: 'alice', pfp: 'lens.png' };
        render(<QuickReply source={Source.Lens} post={take} />);
        expect(screen.getByText('Post your reply')).toBeTruthy();
    });
});

describe('PostStatistics', () => {
    const timestamp = Date.UTC(2024, 2, 20, 0, 12);
    const items = (container: HTMLElement) =>
        Array.from(container.querySelectorAll('span.whitespace-nowrap')).map((item) => item.textContent);

    test('the Take meta line is date, comments, likes and the publishing app', () => {
        const { container } = render(<PostStatistics post={{ ...take, timestamp }} condensed />);
        const line = items(container);
        expect(line).toHaveLength(4);
        expect(line.slice(1)).toEqual(['2comments', '3likes', 'Posted via Firefly']);
    });

    test('the default detail line keeps reposts', () => {
        const { container } = render(<PostStatistics post={{ ...take, timestamp }} />);
        expect(items(container).slice(1)).toEqual(['3likes', '2comments', '1repost', 'Posted via Firefly']);
    });
});

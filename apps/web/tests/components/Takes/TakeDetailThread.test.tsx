// @vitest-environment jsdom

import { MetadataAttributeType, Source } from '@dimensiondev/enums';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NullComponent, PassthroughComponent } from '@tests/fixtures/components.js';
import { LTP1_SPEC_EXAMPLES } from '@tests/fixtures/ltp1SpecExamples.js';

const mocks = vi.hoisted(() => ({
    flags: { comments: true },
    actionsProps: [] as Array<Record<string, unknown>>,
    headerProps: [] as Array<Record<string, unknown>>,
}));

vi.mock('#/constants/featureFlags.js', () => ({ FEATURE_FLAGS: mocks.flags }));
vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('@dimensiondev/hooks/useHover', () => ({ useHover: () => false }));
vi.mock('#/esm/navigation.js', () => ({ usePathname: () => '/post/lens/reply-1' }));
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { removeQueries: vi.fn() } }));
vi.mock('#/hooks/useIsProfileMuted.js', () => ({ useIsProfileMuted: () => false }));
vi.mock('#/store/useGlobalStore.js', () => ({ useGlobalState: () => ({ setScrollIndex: vi.fn() }) }));
vi.mock('#/components/NoSSR.js', () => ({ NoSSR: PassthroughComponent }));
vi.mock('#/components/Posts/ActionType.js', () => ({ FeedActionType: NullComponent }));
vi.mock('#/components/Posts/PostBody.js', () => ({ PostBody: () => <p>body</p> }));
vi.mock('#/components/Posts/PostHeader.js', () => ({
    PostHeader: (props: Record<string, unknown>) => {
        mocks.headerProps.push(props);
        return <header>{props.badge as ReactNode}</header>;
    },
}));
vi.mock('#/components/Actions/PostActions.js', () => ({
    PostActions: (props: Record<string, unknown>) => {
        mocks.actionsProps.push(props);
        return null;
    },
}));
vi.mock('#/components/Actions/PostActionsWithGrid.js', () => ({ PostActionsWithGrid: NullComponent }));
vi.mock('#/components/Actions/PostStatistics.js', () => ({ PostStatistics: NullComponent }));
vi.mock('#/components/Takes/TakeAuthorBadge.js', () => ({ TakeAuthorBadge: () => <i>take-badge</i> }));
// jsdom has no matchMedia; the quoted card's indent follows the phone breakpoint.
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useIsMedium: () => false }));
vi.mock('#/components/Takes/TakeQuotedCard.js', () => ({
    TakeQuotedCard: ({ context }: { context: { type: string } }) => <i>{`card:${context.type}`}</i>,
}));

import { ThreadBody } from '#/components/Posts/ThreadBody.js';
import { TAKE_ACTIONS_MASK, TAKE_REPLY_COMPOSE_OPTIONS } from '#/components/Takes/takeActions.js';
import { LTP1_CONTEXT_ATTRIBUTE_KEY } from '#/helpers/ltp1.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function lensPost(envelope: unknown | null): Post {
    return {
        source: Source.Lens,
        postId: 'take-1',
        author: { handle: 'alice', profileId: 'alice', source: Source.Lens },
        sendFrom: { displayName: 'Firefly', name: 'Firefly', id: '0x2F205D5bbDB60c170adF81Fb6C0F2F79331f3fAE' },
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
    } as unknown as Post;
}

beforeEach(() => {
    mocks.flags.comments = true;
    mocks.actionsProps.length = 0;
    mocks.headerProps.length = 0;
});
afterEach(cleanup);

describe('ThreadBody above a reply', () => {
    test('a parent Take keeps its badge, card and the four Take actions', () => {
        render(<ThreadBody post={lensPost(LTP1_SPEC_EXAMPLES.s8_9_8.envelope)} isDetail />);
        expect(screen.getByText('take-badge')).toBeTruthy();
        expect(screen.getByTestId('take-quoted-card').textContent).toBe('card:hyperliquid-perp-trade');
        expect(mocks.headerProps[0]).toMatchObject({ hideHeaderHandle: true, hideNonFireflySourceIcon: true });
        expect(mocks.actionsProps[0]).toMatchObject({
            actionsMask: TAKE_ACTIONS_MASK,
            showLikeCount: true,
            commentComposeOptions: TAKE_REPLY_COMPOSE_OPTIONS,
        });
    });

    test('a plain parent, or any parent with the Takes switch off, stays a plain thread post', () => {
        render(<ThreadBody post={lensPost(null)} isDetail />);
        mocks.flags.comments = false;
        render(<ThreadBody post={lensPost(LTP1_SPEC_EXAMPLES.s8_9_8.envelope)} isDetail />);
        expect(screen.queryByText('take-badge')).toBeNull();
        expect(screen.queryByTestId('take-quoted-card')).toBeNull();
        expect(mocks.actionsProps.map((props) => props.actionsMask)).toEqual([undefined, undefined]);
    });
});

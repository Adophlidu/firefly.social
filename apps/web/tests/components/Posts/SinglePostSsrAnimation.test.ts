import { Source } from '@dimensiondev/enums';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

import { PassthroughComponent } from '@tests/fixtures/components.js';

vi.mock('@dimensiondev/hooks/useHover', () => ({ useHover: () => false }));
vi.mock('@dimensiondev/hooks/useEverSeen', () => ({ useEverSeen: () => [false, vi.fn()] }));
vi.mock('@dimensiondev/hooks/useForkRef', () => ({ useForkRef: () => vi.fn() }));
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useIsMedium: () => false }));
vi.mock('@dimensiondev/hooks/useMounted', () => ({ useMounted: () => false }));
vi.mock('@dimensiondev/ui/DisableScrollRestore', () => ({ useDisableScrollRestore: () => false }));
vi.mock('#/components/Actions/PostActions.js', () => ({ PostActions: () => null }));
vi.mock('#/components/Article/TwitterArticleBody.js', () => ({ TwitterArticleBody: () => null }));
vi.mock('#/components/EmbedCards/index.js', () => ({ EmbedCards: () => null }));
vi.mock('#/components/ErrorBoundary/index.js', () => ({
    ErrorBoundary: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock('#/components/Markup/NakedMarkup.js', () => ({
    NakedMarkup: ({ children }: { children?: ReactNode }) => createElement('span', null, children),
}));
vi.mock('#/components/Markup/PostMarkup.js', () => ({ PostMarkup: () => null }));
vi.mock('#/components/NoSSR.js', () => ({ NoSSR: PassthroughComponent }));
vi.mock('#/components/Poll/FramePoll.js', () => ({ FramePoll: () => null }));
vi.mock('#/components/Poll/PollCard.js', () => ({ PollCard: () => null }));
vi.mock('#/components/Posts/ActionType.js', () => ({ FeedActionType: () => null }));
vi.mock('#/components/Posts/Attachment.js', () => ({ Attachments: () => null }));
vi.mock('#/components/Posts/ContentTranslator.js', () => ({ ContentTranslator: () => null }));
vi.mock('#/components/Posts/PostBodyDecryption.js', () => ({ PostBodyDecryption: () => null }));
vi.mock('#/components/Posts/PostBodyModeration.js', () => ({ PostBodyModeration: () => null }));
vi.mock('#/components/Posts/PostBodyReplyContent.js', () => ({ PostBodyReplyContent: () => null }));
vi.mock('#/components/Posts/PostHeader.js', () => ({ PostHeader: () => null }));
vi.mock('#/components/Posts/PostLinks.js', () => ({ PostLinks: () => null }));
vi.mock('#/components/Posts/LegacyCommentBodyFooter.js', () => ({ LegacyCommentBodyFooter: () => null }));
vi.mock('#/components/Posts/PositionBadge.js', () => ({ PositionBadge: () => null }));
vi.mock('#/components/RedPacket/hooks/useParseRedPacket.js', () => ({
    useParseRedPacket: () => ({ isLoading: false, payloadImage: undefined, metadata: undefined }),
}));
vi.mock('#/components/RedPacket/RedPacketCard.js', () => ({ RedPacketCard: () => null }));
vi.mock('#/components/TrumpTruthSocial/TruthSocialPostMarkup.js', () => ({ TruthSocialPostMarkup: () => null }));
vi.mock('#/components/Prediction/PredictionContext.js', async () => {
    const { createContext } = await import('react');
    return { PredictionContext: createContext({}) };
});
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { removeQueries: vi.fn() } }));
vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ push: vi.fn() }),
}));
vi.mock('next/navigation.js', () => ({
    usePathname: () => '/posts',
}));
vi.mock('#/helpers/getPostUrl.js', () => ({ getPostUrl: () => '/post/Farcaster/post-1' }));
vi.mock('#/helpers/lpt1.js', () => ({ buildOrbComposePayload: vi.fn() }));
vi.mock('#/helpers/prediction/lpt1PositionDisplay.js', () => ({
    resolvePositionDisplayContext: () => ({ marketTitle: undefined, outcomeLabel: undefined }),
}));
vi.mock('#/hooks/useIsProfileMuted.js', () => ({ useIsProfileMuted: () => false }));
vi.mock('#/store/useGlobalStore.js', () => {
    const setScrollIndex = vi.fn();
    const useGlobalState = () => ({ setScrollIndex });
    useGlobalState.use = { setScrollIndex: () => setScrollIndex };
    return { useGlobalState };
});

import { SinglePost } from '#/components/Posts/SinglePost.js';
import { LegacyCommentTimelineCell } from '#/components/Posts/LegacyCommentTimelineCell.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const post = {
    author: { profileId: 'author-1', source: Source.Farcaster },
    isHidden: false,
    isThread: false,
    metadata: { content: { content: 'hello' } },
    postId: 'post-1',
    publicationId: 'publication-1',
    source: Source.Farcaster,
    stats: { comments: 0 },
} as Post;

const quotedPost = {
    ...post,
    metadata: { content: { content: 'quoted post' } },
    postId: 'quote-1',
    publicationId: 'quote-publication-1',
} as Post;

describe('SinglePost SSR animation', () => {
    test('renders seeded posts visible on the server', () => {
        const html = renderToStaticMarkup(createElement(SinglePost, { disableAnimate: true, post }));

        expect(html).toContain('style="opacity:1"');
        expect(html).not.toContain('style="opacity:0"');
    });

    test('keeps the initial animation for later client posts', () => {
        const html = renderToStaticMarkup(createElement(SinglePost, { post }));

        expect(html).toContain('style="opacity:0"');
    });

    test('renders a seeded quoted post and its quote visible on the server', () => {
        const html = renderToStaticMarkup(
            createElement(SinglePost, { disableAnimate: true, post: { ...post, quoteOn: quotedPost } }),
        );

        expect(html).toContain('quoted post');
        expect(html).not.toContain('style="opacity:0"');
    });

    test('keeps the quote animation for later client posts', () => {
        const html = renderToStaticMarkup(createElement(SinglePost, { post: { ...post, quoteOn: quotedPost } }));

        expect(html.match(/style="opacity:0"/g)).toHaveLength(2);
    });

    test('keeps a server-seeded World Cup post visible through the Orb cell chain', () => {
        const html = renderToStaticMarkup(createElement(LegacyCommentTimelineCell, { disableAnimate: true, post }));

        expect(html).toContain('style="opacity:1"');
        expect(html).not.toContain('style="opacity:0"');
    });
});

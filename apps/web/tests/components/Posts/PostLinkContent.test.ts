// @vitest-environment jsdom
import { Source } from '@dimensiondev/enums';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

interface OembedLayoutProps {
    minimized?: boolean;
    data: { og: { isLarge: boolean } };
}

const { OembedLayoutMock } = vi.hoisted(() => ({
    OembedLayoutMock: vi.fn((_props: OembedLayoutProps) => null),
}));

vi.mock('#/components/Oembed/index.js', () => ({ OembedLayout: OembedLayoutMock }));
vi.mock('#/components/Article/ArticleBody.js', () => ({ ArticleBody: () => null }));
vi.mock('#/components/Article/TwitterArticleBody.js', () => ({ TwitterArticleBody: () => null }));
vi.mock('#/components/EmbedCards/index.js', () => ({ EmbedCards: () => null }));
vi.mock('#/components/EmbedCards/TokenCard.js', () => ({ TokenCard: () => null }));
vi.mock('#/components/ErrorBoundary/index.js', () => ({
    ErrorBoundary: ({ children }: { children?: ReactNode }) => children,
    SilentErrorBoundary: ({ children }: { children?: ReactNode }) => children,
}));
vi.mock('#/components/Frame/CollapsedFrames.js', () => ({ CollapsedFrames: () => null }));
vi.mock('#/components/Frame/Layout.js', () => ({ FrameLayout: () => null }));
vi.mock('#/components/Markup/NakedMarkup.js', () => ({ NakedMarkup: () => null }));
vi.mock('#/components/Markup/PostMarkup.js', () => ({ PostMarkup: () => null }));
vi.mock('#/components/Poll/FramePoll.js', () => ({ FramePoll: () => null }));
vi.mock('#/components/Poll/PollCard.js', () => ({ PollCard: () => null }));
vi.mock('#/components/Posts/Attachment.js', () => ({ Attachments: () => null }));
vi.mock('#/components/Posts/ContentTranslator.js', () => ({ ContentTranslator: () => null }));
vi.mock('#/components/Posts/PostBodyReplyContent.js', () => ({ PostBodyReplyContent: () => null }));
vi.mock('#/components/Posts/PostLinks.js', () => ({ PostLinks: () => null }));
vi.mock('#/components/Posts/PredictionEventCard.js', () => ({ PredictionEventCard: () => null }));
vi.mock('#/components/Posts/PredictionProfileCard.js', () => ({ PredictionProfileCard: () => null }));
vi.mock('#/components/Posts/Quote.js', () => ({ Quote: () => null }));
vi.mock('#/components/Posts/TweetSpace.js', () => ({ TweetSpace: () => null }));
vi.mock('#/components/RedPacket/hooks/useParseRedPacket.js', () => ({
    useParseRedPacket: () => ({ isLoading: false, payloadImage: undefined, metadata: undefined }),
}));
vi.mock('#/components/RedPacket/RedPacketCard.js', () => ({ RedPacketCard: () => null }));
vi.mock('#/components/Snap/Layout.js', () => ({ SnapLayout: () => null }));
vi.mock('#/components/Snapshot/SnapshotBody.js', () => ({ SnapshotBody: () => null }));
vi.mock('#/components/TrumpTruthSocial/TruthSocialPostMarkup.js', () => ({
    TruthSocialPostMarkup: () => null,
}));
vi.mock('#/configs/queryClient.js', () => ({ queryClient: { removeQueries: vi.fn() } }));
vi.mock('#/hooks/useIsProfileMuted.js', () => ({ useIsProfileMuted: () => false }));
vi.mock('@bprogress/next', () => ({
    useRouter: () => ({ push: vi.fn() }),
}));

import { PostLinkContent } from '#/components/Posts/PostLinkContent.js';
import { POLL_CHOICE_TYPE, POLL_STRATEGIES } from '#/constants/poll.js';
import type { ClassifyPostLinkResult } from '#/providers/firefly/worker/getClassifyPostLinks.js';
import type { Post } from '#/providers/types/SocialMedia.js';

const LINK_URL = 'https://firefly.social/blog/perps-500-pnl';

function makeResult(isLarge: boolean): ClassifyPostLinkResult {
    return {
        oembed: {
            og: {
                type: 'website',
                favicon: '',
                title: 'Perps 500× PnL: how the leaderboard works',
                description: 'How realized and unrealized PnL are computed.',
                site: 'firefly.social',
                url: LINK_URL,
                image: { url: 'https://img.firefly.social/perps-og.png', width: 1200, height: 630 },
                isLarge,
                html: null,
                locale: null,
            },
        },
    };
}

const basePost = {
    author: { profileId: 'author-1', source: Source.Farcaster },
    metadata: { locale: 'en', content: { content: 'check this out' } },
    postId: 'post-1',
    publicationId: 'publication-1',
    source: Source.Farcaster,
} as Post;

const postWithAttachment = {
    ...basePost,
    metadata: {
        ...basePost.metadata,
        content: {
            ...basePost.metadata.content,
            attachments: [{ uri: 'https://img.firefly.social/photo.png' }],
        },
    },
} as Post;

function renderLink(post: Post, data: ClassifyPostLinkResult, forceMinimizedOembed?: boolean) {
    OembedLayoutMock.mockClear();
    renderToStaticMarkup(createElement(PostLinkContent, { data, url: LINK_URL, post, forceMinimizedOembed }));
    expect(OembedLayoutMock).toHaveBeenCalledTimes(1);
    return OembedLayoutMock.mock.calls[0][0];
}

describe('PostLinkContent minimized large OG', () => {
    test('minimizes a large OG when the post has media attachments, without mutating og.isLarge', () => {
        const props = renderLink(postWithAttachment, makeResult(true));

        expect(props.minimized).toBe(true);
        expect(props.data.og.isLarge).toBe(true);
    });

    test('minimizes a large OG when the post carries a red packet payload', () => {
        const post = {
            ...basePost,
            metadata: {
                ...basePost.metadata,
                content: { ...basePost.metadata.content, content: 'lucky drop #FireflyLuckyDrop' },
            },
        } as Post;

        const props = renderLink(post, makeResult(true));

        expect(props.minimized).toBe(true);
    });

    test('minimizes a large OG when the post has a poll', () => {
        const postWithPoll = {
            ...basePost,
            poll: {
                id: 'poll-1',
                options: [{ id: 'opt-1', label: 'Yes' }],
                source: Source.Farcaster,
                durationSeconds: 86400,
                type: POLL_CHOICE_TYPE.Single,
                strategies: POLL_STRATEGIES.None,
            },
        } as Post;

        const props = renderLink(postWithPoll, makeResult(true));

        expect(props.minimized).toBe(true);
    });

    test('keeps the hero layout for a large OG on a plain post', () => {
        const props = renderLink(basePost, makeResult(true));

        expect(props.minimized).toBe(false);
    });

    test('never minimizes a small OG, even with attachments', () => {
        const props = renderLink(postWithAttachment, makeResult(false));

        expect(props.minimized).toBe(false);
    });

    test('minimizes a large OG when forceMinimizedOembed is set (rich embeds share the post)', () => {
        const props = renderLink(basePost, makeResult(true), true);

        expect(props.minimized).toBe(true);
    });
});

import { PostType, Source } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { PassthroughComponent } from '@tests/fixtures/components.js';

vi.mock('@dimensiondev/ui/ClickableArea', () => ({
    ClickableArea: PassthroughComponent,
}));
vi.mock('@dimensiondev/ui/CollapsedContent', () => ({
    CollapsedContent: () => createElement('div', { 'data-testid': 'collapsed-content' }, 'Post has been deleted'),
}));
vi.mock('#/components/Link.js', () => ({
    Link: PassthroughComponent,
}));
vi.mock('#/components/Posts/ThreadBody.js', () => ({
    ThreadBody: ({ post }: { post: { postId: string; isHidden?: boolean } }) =>
        createElement('div', { 'data-testid': `thread-${post.postId}`, 'data-hidden': String(Boolean(post.isHidden)) }),
}));
vi.mock('#/components/Posts/ThreadBodyWithQuery.js', () => ({
    ThreadBodyWithQuery: ({ postId }: { postId: string }) => createElement('div', { 'data-testid': `query-${postId}` }),
}));
vi.mock('#/esm/navigation.js', () => ({
    usePathname: () => '/profile/lens/alice',
}));
vi.mock('#/hooks/useCurrentProfile.js', () => ({
    useCurrentProfile: () => null,
}));

import { FeedActionType } from '#/components/Posts/ActionType.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function createPost(postId: string, overrides: Partial<Post> = {}): Post {
    return {
        publicationId: postId,
        postId,
        source: Source.Lens,
        type: PostType.Post,
        isHidden: false,
        author: { profileId: 'alice', source: Source.Lens },
        metadata: { locale: 'en', content: { content: postId } },
        ...overrides,
    } as Post;
}

describe('FeedActionType deleted thread ancestors', () => {
    it('disconnects deleted parent and its ancestors on non-detail pages', () => {
        const p1 = createPost('p1');
        const p2Deleted = createPost('p2', { type: PostType.Comment, isHidden: true });
        const p3 = createPost('p3', { type: PostType.Comment, root: p1, commentOn: p2Deleted });

        const html = renderToStaticMarkup(createElement(FeedActionType, { post: p3, isDetail: false }));

        expect(html).not.toContain('data-testid="thread-p1"');
        expect(html).not.toContain('data-testid="thread-p2"');
    });

    it('hides only the deleted root on non-detail pages while keeping a live parent thread', () => {
        const p1Deleted = createPost('p1', { isHidden: true });
        const p2 = createPost('p2', { type: PostType.Comment, isHidden: false });
        const p3 = createPost('p3', { type: PostType.Comment, root: p1Deleted, commentOn: p2 });

        const html = renderToStaticMarkup(createElement(FeedActionType, { post: p3, isDetail: false }));

        expect(html).not.toContain('data-testid="thread-p1"');
        expect(html).toContain('data-testid="thread-p2"');
    });

    it('renders deleted parent and root placeholders on detail pages', () => {
        const p1 = createPost('p1');
        const p2Deleted = createPost('p2', { type: PostType.Comment, isHidden: true });
        const p3 = createPost('p3', { type: PostType.Comment, root: p1, commentOn: p2Deleted });

        const html = renderToStaticMarkup(createElement(FeedActionType, { post: p3, isDetail: true }));

        expect(html).toContain('data-testid="thread-p1"');
        expect(html).toContain('data-testid="thread-p2"');
        expect(html).toContain('data-hidden="true"');
    });

    it('renders isParentDeleted collapsed placeholder only on detail pages', () => {
        const farcasterReply = createPost('fc-reply', {
            source: Source.Farcaster,
            type: PostType.Post,
            isParentDeleted: true,
        });

        const detailHtml = renderToStaticMarkup(
            createElement(FeedActionType, { post: farcasterReply, isDetail: true }),
        );
        const timelineHtml = renderToStaticMarkup(
            createElement(FeedActionType, { post: farcasterReply, isDetail: false }),
        );

        expect(detailHtml).toContain('data-testid="collapsed-content"');
        expect(timelineHtml).not.toContain('data-testid="collapsed-content"');
    });
});

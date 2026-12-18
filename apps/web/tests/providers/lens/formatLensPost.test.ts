import { AttachmentType, PostType } from '@dimensiondev/enums';
import type { AnyPost } from '@lens-protocol/client';
import { describe, expect, it, vi } from 'vitest';

import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { MediaImageType } from '#/providers/lens/lensEnums.js';

vi.mock('#/helpers/getPollFrameUrl.js', () => ({
    getPollFrameUrl: () => 'https://frame.example/poll',
}));

vi.mock('#/providers/lens/formatLensProfile.js', () => ({
    formatLensProfileV3: (account: {
        address: string;
        username?: { localName?: string };
        metadata?: { name?: string };
    }) => ({
        profileId: account.address,
        handle: account.username?.localName ?? '',
        displayName: account.metadata?.name ?? '',
        source: 'Lens',
    }),
    formatLensProfileByMention: () => ({ profileId: '', handle: '' }),
}));

const SHARING_LINK = 'https://x.com/defiantnews/status/2085779897910440396?s=46';
const POST_CONTENT = `eip 8363 feels like it is going to kill all things if it passes. \n\n\n${SHARING_LINK}`;

function linkPost(overrides: Record<string, unknown> = {}): AnyPost {
    return {
        __typename: 'Post',
        id: '98810852704522159999541482291878686703341520946080962458964501252904961549217',
        slug: '2t443qpyby1508vddh6',
        timestamp: '2026-08-08T09:52:09+00:00',
        isDeleted: false,
        contentUri: 'lens://d4bc9b446e98ea00b451230afb5e6c6703d61a871f151b70b439253405d245c9',
        author: {
            address: '0xEB1F379c1aCeeCDd3A52CcbE856a7872475b31cB',
            owner: '0xEB1F379c1aCeeCDd3A52CcbE856a7872475b31cB',
            username: { localName: 'kipto', value: 'lens/kipto' },
            metadata: { name: 'Kimmo' },
        },
        metadata: {
            __typename: 'LinkMetadata',
            content: POST_CONTENT,
            sharingLink: SHARING_LINK,
            locale: 'en',
            tags: [],
            attributes: [],
            attachments: [],
        },
        mentions: [],
        stats: {
            comments: 0,
            reposts: 0,
            quotes: 0,
            upvotes: 0,
            bookmarks: 0,
            collects: 0,
        },
        actions: [],
        feed: {},
        app: { metadata: { name: 'Orb' } },
        quoteOf: null,
        commentOn: null,
        ...overrides,
    } as unknown as AnyPost;
}

describe('formatLensPostV3 club channels', () => {
    it('keeps the group and feed addresses distinct on posts, reposts and quoted posts', () => {
        const group = { address: '0x2222222222222222222222222222222222222222' };
        const feed = { address: '0x3333333333333333333333333333333333333333', group };
        const original = linkPost({ feed });
        const repost = linkPost({ __typename: 'Repost', repostOf: original });
        const quote = formatLensPostV3(linkPost({ quoteOf: original }));

        const channel = { id: group.address, feedId: feed.address };
        expect(formatLensPostV3(original).channel).toMatchObject(channel);
        expect(formatLensPostV3(repost).channel).toMatchObject(channel);
        expect(quote.quoteOn?.channel).toMatchObject(channel);
        expect(quote.channel).toBeUndefined();
    });
});

describe('formatLensPostV3 LinkMetadata', () => {
    it('keeps Orb link-post text and treats sharingLink as an oembed URL', () => {
        const post = formatLensPostV3(linkPost());

        expect(post.metadata.content?.content).toBe(POST_CONTENT);
        expect(post.metadata.content?.oembedUrls).toContain(SHARING_LINK);
        expect(post.metadata.content?.oembedUrl).toBe(SHARING_LINK);
        expect(post.sendFrom?.name).toBe('Orb');
        expect(post.metadata.locale).toBe('en');
    });

    it('maps LinkMetadata image attachments onto the post', () => {
        const imageUrl = 'https://example.com/preview.png';
        const post = formatLensPostV3(
            linkPost({
                metadata: {
                    __typename: 'LinkMetadata',
                    content: POST_CONTENT,
                    sharingLink: SHARING_LINK,
                    locale: 'en',
                    tags: [],
                    attributes: [],
                    attachments: [{ __typename: 'MediaImage', item: imageUrl, type: MediaImageType.Png }],
                },
            }),
        );

        expect(post.metadata.content?.attachments).toEqual([
            expect.objectContaining({ uri: imageUrl, type: AttachmentType.Image }),
        ]);
        expect(post.mediaObjects).toEqual([expect.objectContaining({ url: imageUrl })]);
    });
});

describe('formatLensPostV3 commentOn type', () => {
    it('marks an intermediate commentOn as Comment when root differs from commentOn', () => {
        const root = linkPost({ id: 'p1', slug: 'slug-p1' });
        const middle = linkPost({ id: 'p2', slug: 'slug-p2' });
        const reply = formatLensPostV3(linkPost({ id: 'p3', slug: 'slug-p3', root, commentOn: middle }));

        expect(reply.type).toBe(PostType.Comment);
        expect(reply.root?.postId).toBe('p1');
        expect(reply.root?.type).toBe(PostType.Post);
        expect(reply.commentOn?.postId).toBe('p2');
        expect(reply.commentOn?.type).toBe(PostType.Comment);
    });

    it('keeps commentOn as Post when replying directly to the root post', () => {
        const root = linkPost({ id: 'p1', slug: 'slug-p1' });
        const reply = formatLensPostV3(linkPost({ id: 'p2', slug: 'slug-p2', root, commentOn: root }));

        expect(reply.type).toBe(PostType.Comment);
        expect(reply.root).toBeUndefined();
        expect(reply.commentOn?.postId).toBe('p1');
        expect(reply.commentOn?.type).toBe(PostType.Post);
    });
});

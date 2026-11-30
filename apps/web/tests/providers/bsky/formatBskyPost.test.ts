import type { AppBskyFeedDefs } from '@atproto/api';
import { AttachmentType } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { formatBskyPost } from '#/providers/bsky/formatBskyFeedPost.js';

const THUMB = 'https://cdn.bsky.app/img/feed_thumbnail/plain/did:plc:abc/thumb@jpeg';

function createPostView(uri: string): AppBskyFeedDefs.PostView {
    return {
        $type: 'app.bsky.feed.defs#postView',
        uri: 'at://did:plc:abc/app.bsky.feed.post/3lxyz',
        cid: 'bafycid',
        author: {
            $type: 'app.bsky.actor.defs#profileViewBasic',
            did: 'did:plc:abc',
            handle: 'someone.bsky.social',
        },
        record: { $type: 'app.bsky.feed.post', text: '', createdAt: '2026-09-01T00:00:00.000Z' },
        indexedAt: '2026-09-01T00:00:00.000Z',
        embed: {
            $type: 'app.bsky.embed.external#view',
            external: {
                $type: 'app.bsky.embed.external#viewExternal',
                uri,
                title: 'A Chatty Cat',
                description: 'ALT: A Chatty Cat',
                thumb: THUMB,
            },
        },
    } as unknown as AppBskyFeedDefs.PostView;
}

describe('formatBskyPost GIF embeds', () => {
    test('turns a KLIPY external embed into a playable animated GIF', () => {
        const post = formatBskyPost(
            createPostView(
                'https://static.klipy.com/ii/abc123/73/ac/gifSlug.gif?hh=376&ww=498&mp4=mp4Slug&webm=webmSlug',
            ),
        );

        expect(post.metadata.content?.attachments).toEqual([
            {
                type: AttachmentType.AnimatedGif,
                uri: 'https://k.gifs.bsky.app/ii/abc123/73/ac/mp4Slug.mp4',
                coverUri: THUMB,
                title: 'A Chatty Cat',
                width: 498,
                height: 376,
            },
        ]);
    });

    test('still handles legacy Tenor embeds', () => {
        const post = formatBskyPost(createPostView('https://media.tenor.com/nsAAAAAC/name.gif?hh=376&ww=498'));

        expect(post.metadata.content?.attachments).toEqual([
            {
                type: AttachmentType.AnimatedGif,
                uri: 'https://media.tenor.com/nsAAAAP3/name.webm',
                coverUri: THUMB,
                title: 'A Chatty Cat',
            },
        ]);
    });

    test('falls back to an image when the KLIPY uri carries no video slugs', () => {
        const uri = 'https://static.klipy.com/ii/abc123/73/ac/gifSlug.gif?hh=376&ww=498';
        const post = formatBskyPost(createPostView(uri));

        expect(post.metadata.content?.attachments).toEqual([{ type: AttachmentType.Image, uri }]);
    });
});

describe('formatBskyPost image embeds', () => {
    function createImagePostView(alt: string): AppBskyFeedDefs.PostView {
        return {
            ...createPostView(''),
            embed: {
                $type: 'app.bsky.embed.images#view',
                images: [{ $type: 'app.bsky.embed.images#viewImage', thumb: THUMB, fullsize: THUMB, alt }],
            },
        } as unknown as AppBskyFeedDefs.PostView;
    }

    test('keeps the author-written alt text', () => {
        const post = formatBskyPost(createImagePostView('A cat on a keyboard'));

        expect(post.metadata.content?.attachments?.[0]?.alt).toBe('A cat on a keyboard');
    });

    test('leaves alt unset when the image has no description', () => {
        const post = formatBskyPost(createImagePostView(''));

        expect(post.metadata.content?.attachments?.[0]?.alt).toBeUndefined();
    });
});

describe('formatBskyPost quoted post media', () => {
    const quotedRecord = {
        $type: 'app.bsky.embed.record#viewRecord',
        uri: 'at://did:plc:quoted/app.bsky.feed.post/3lquoted',
        cid: 'bafyquoted',
        author: { $type: 'app.bsky.actor.defs#profileViewBasic', did: 'did:plc:quoted', handle: 'quoted.bsky.social' },
        value: { $type: 'app.bsky.feed.post', text: '', createdAt: '2026-09-01T00:00:00.000Z' },
        indexedAt: '2026-09-01T00:00:00.000Z',
        embeds: [
            {
                $type: 'app.bsky.embed.images#view',
                images: [{ $type: 'app.bsky.embed.images#viewImage', thumb: THUMB, fullsize: THUMB, alt: '' }],
            },
        ],
    };

    test('keeps the image of a post quoted with media', () => {
        const post = formatBskyPost({
            ...createPostView('https://en.wikipedia.org/wiki/Clock'),
            embed: {
                $type: 'app.bsky.embed.recordWithMedia#view',
                record: { $type: 'app.bsky.embed.record#view', record: quotedRecord },
                media: {
                    $type: 'app.bsky.embed.external#view',
                    external: { uri: 'https://en.wikipedia.org/wiki/Clock', title: 'Clock', description: '' },
                },
            },
        } as unknown as AppBskyFeedDefs.PostView);

        expect(post.quoteOn?.metadata.content?.attachments).toEqual([{ type: AttachmentType.Image, uri: THUMB }]);
    });

    test('keeps the image of a plain quoted post', () => {
        const post = formatBskyPost({
            ...createPostView(''),
            embed: { $type: 'app.bsky.embed.record#view', record: quotedRecord },
        } as unknown as AppBskyFeedDefs.PostView);

        expect(post.quoteOn?.metadata.content?.attachments).toEqual([{ type: AttachmentType.Image, uri: THUMB }]);
    });
});

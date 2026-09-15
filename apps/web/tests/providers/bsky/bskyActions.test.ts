import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import { publishPostToBsky } from '#/providers/bsky/publishPostToBsky.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Source, PostType, RestrictionType } from '@dimensiondev/enums';

import { BskyClient } from '#/providers/bsky/BskyClient.js';
import {
    blockBskyProfile,
    deleteBskyPost,
    followBskyProfile,
    likeBskyPost,
    mirrorBskyPost,
    muteBskyProfile,
    unblockBskyProfile,
    unfollowBskyProfile,
    unlikeBskyPost,
    unmirrorBskyPost,
    unmuteBskyProfile,
} from '#/providers/bsky/bskyActions.js';
import { getBskyNotificationSettings } from '#/providers/bsky/getBskyNotificationSettings.js';
import { joinBskyChannel } from '#/providers/bsky/joinBskyChannel.js';
import { leaveBskyChannel } from '#/providers/bsky/leaveBskyChannel.js';
import { setBskyNotificationSettings } from '#/providers/bsky/setBskyNotificationSettings.js';
import { updateBskyProfile } from '#/providers/bsky/updateBskyProfile.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

const mocks = vi.hoisted(() => ({
    holder: { agent: null as unknown as BskyClient, sessionRequired: {} },
    fetchBlob: vi.fn(),
}));
vi.mock('#/providers/bsky/SessionHolder.js', () => ({ bskySessionHolder: mocks.holder }));
vi.mock('#/providers/bsky/resolveBskyEmbed.js', () => ({ resolveBskyEmbed: vi.fn().mockResolvedValue(undefined) }));
vi.mock('#/helpers/fetchBlob.js', () => ({ fetchBlob: (...args: unknown[]) => mocks.fetchBlob(...args) }));
const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
const did = 'did:plc:viewer';
const postUri = 'at://did:plc:author/app.bsky.feed.post/post';
let requests: Request[];
let responses: Response[];
beforeEach(() => {
    requests = [];
    responses = [];
    mocks.holder.agent = new BskyClient({
        did,
        fetchHandler: async (url, init) => {
            requests.push(new Request(new URL(url, 'https://pds.example'), init));
            const response = responses.shift();
            if (!response) throw new Error(`Unexpected request ${url}`);
            return response;
        },
    });
});
afterEach(() => vi.restoreAllMocks());
const post = (viewer = {}) => json({ posts: [{ uri: postUri, cid: 'post-cid', viewer }] });
const profile = (viewer = {}) => json({ did: 'did:plc:alice', viewer });
const created = (collection: string) => json({ uri: `at://${did}/${collection}/new`, cid: 'created-cid' });

describe('direct Bsky writes', () => {
    it('likes and reposts using the real post CID; existing reactions are idempotent', async () => {
        responses.push(
            post(),
            created('app.bsky.feed.like'),
            post(),
            created('app.bsky.feed.repost'),
            post({ like: 'at://like' }),
        );
        await likeBskyPost('author_post');
        expect(await mirrorBskyPost('author_post')).toBe(`at://${did}/app.bsky.feed.repost/new`);
        await likeBskyPost('author_post');
        expect(requests).toHaveLength(5);
        for (const request of [requests[1], requests[3]]) {
            expect(request.url).toBe('https://pds.example/xrpc/com.atproto.repo.createRecord');
            expect(await request.json()).toMatchObject({
                repo: did,
                record: { subject: { uri: postUri, cid: 'post-cid' } },
            });
        }
    });
    it('deletes only viewer-owned reaction and follow records', async () => {
        responses.push(
            post({ like: `at://${did}/app.bsky.feed.like/like` }),
            json({}),
            post({ repost: `at://${did}/app.bsky.feed.repost/repost` }),
            json({}),
            profile({ following: `at://${did}/app.bsky.graph.follow/follow` }),
            json({}),
        );
        await unlikeBskyPost('author_post');
        await unmirrorBskyPost('author_post');
        await unfollowBskyProfile('did:plc:alice');
        expect(requests).toHaveLength(6);
        expect(await requests[1].json()).toEqual({ repo: did, collection: 'app.bsky.feed.like', rkey: 'like' });
        expect(await requests[3].json()).toEqual({ repo: did, collection: 'app.bsky.feed.repost', rkey: 'repost' });
        expect(await requests[5].json()).toEqual({ repo: did, collection: 'app.bsky.graph.follow', rkey: 'follow' });
    });
    it('follows, blocks, unblocks, mutes, and unmutes directly', async () => {
        responses.push(
            profile(),
            created('app.bsky.graph.follow'),
            profile(),
            created('app.bsky.graph.block'),
            profile({ blocking: `at://${did}/app.bsky.graph.block/block` }),
            json({}),
            new Response(null),
            new Response(null),
        );
        expect(await followBskyProfile('did:plc:alice')).toBe(true);
        expect(await blockBskyProfile('did:plc:alice')).toBe(true);
        expect(await unblockBskyProfile('did:plc:alice')).toBe(true);
        expect(await muteBskyProfile('did:plc:alice')).toBe(true);
        expect(await unmuteBskyProfile('did:plc:alice')).toBe(true);
        expect(requests).toHaveLength(8);
        expect(await requests[1].json()).toMatchObject({
            collection: 'app.bsky.graph.follow',
            record: { subject: 'did:plc:alice' },
        });
        expect(await requests[3].json()).toMatchObject({
            collection: 'app.bsky.graph.block',
            record: { subject: 'did:plc:alice' },
        });
        expect(requests[6].url).toContain('/xrpc/app.bsky.graph.muteActor');
        expect(requests[7].url).toContain('/xrpc/app.bsky.graph.unmuteActor');
    });
    it('rejects a foreign record URI before a delete and handles no-op removals', async () => {
        responses.push(post({ like: 'at://did:plc:foreign/app.bsky.feed.like/a' }), post());
        await expect(unlikeBskyPost('author_post')).rejects.toThrow('Invalid Bsky record URI');
        await unlikeBskyPost('author_post');
        expect(requests).toHaveLength(2);
        await expect(deleteBskyPost('foreign_post')).rejects.toThrow('Invalid Bsky record URI');
        expect(requests).toHaveLength(2);
    });
    it('updates notification settings without a social-api round trip', async () => {
        responses.push(json({ notifications: [], priority: false }), new Response(null));
        expect(await getBskyNotificationSettings()).toEqual({ priority: false });
        expect(await setBskyNotificationSettings({ priority: true })).toBe(true);
        expect(requests.map((x) => x.url)).toEqual([
            'https://pds.example/xrpc/app.bsky.notification.listNotifications?limit=1',
            'https://pds.example/xrpc/app.bsky.notification.putPreferences',
        ]);
        expect(await requests[1].json()).toEqual({ priority: true });
    });
    it('preserves unrelated preferences while joining and leaving a feed', async () => {
        const other = { $type: 'app.bsky.actor.defs#interestsPref', tags: ['art'] };
        const channel: Channel = {
            source: Source.Bsky,
            id: 'alice_feed',
            name: 'Feed',
            imageUrl: '',
            url: 'at://did:plc:alice/app.bsky.feed.generator/feed',
            parentUrl: '',
            followerCount: 0,
            timestamp: 0,
        };
        responses.push(json({ preferences: [other] }), new Response(null));
        expect(await joinBskyChannel(channel)).toBe(true);
        const saved = await requests[1].json();
        expect(saved.preferences).toContainEqual(other);
        expect(saved.preferences.find((x: { items?: unknown[] }) => x.items)?.items).toEqual(
            expect.arrayContaining([expect.objectContaining({ value: channel.url, pinned: false })]),
        );
        responses.push(json(saved), new Response(null));
        expect(await leaveBskyChannel(channel)).toBe(true);
        const removed = await requests[3].json();
        expect(removed.preferences).toContainEqual(other);
        expect(
            removed.preferences
                .find((x: { items?: unknown[] }) => x.items)
                ?.items.some((x: { value: string }) => x.value === channel.url),
        ).toBe(false);
        responses.push(json(removed));
        expect(await leaveBskyChannel(channel)).toBe(false);
    });
    it('uploads avatar bytes to the PDS and preserves unedited profile fields', async () => {
        const blob = new Blob(['avatar'], { type: 'image/png' });
        const reference = { $type: 'blob', ref: { $link: 'bafy-avatar' }, mimeType: 'image/png', size: 6 };
        mocks.fetchBlob.mockResolvedValue(blob);
        responses.push(
            json({
                cid: 'profile-cid',
                value: { $type: 'app.bsky.actor.profile', description: 'bio', banner: { ref: 'old' } },
            }),
            json({ blob: reference }),
            created('app.bsky.actor.profile'),
        );
        expect(await updateBskyProfile({ displayName: 'Alice', pfp: 'blob:avatar' })).toBe(true);
        expect(await requests[1].text()).toBe('avatar');
        expect(await requests[2].json()).toMatchObject({
            swapRecord: 'profile-cid',
            record: { displayName: 'Alice', description: 'bio', banner: { ref: 'old' }, avatar: reference },
        });
    });
});

describe('native post publishing', () => {
    it('publishes post and gates atomically with shared record keys and UTF-8 facets', async () => {
        responses.push(
            json({ did: 'did:plc:alice' }),
            json({
                results: [
                    {
                        $type: 'com.atproto.repo.applyWrites#createResult',
                        uri: `at://${did}/app.bsky.feed.post/new`,
                        cid: 'new-cid',
                    },
                ],
            }),
        );
        const post: Post = {
            postId: '',
            publicationId: '',
            source: Source.Bsky,
            author: createDummyProfile(Source.Bsky),
            type: PostType.Post,
            restrictions: [RestrictionType.MentionedProfiles],
            metadata: { locale: 'en', content: { content: '😀 @alice.test' } },
        };
        expect(await publishPostToBsky(post, false, { disableQuote: true, langs: ['en'] })).toEqual({
            uri: `at://${did}/app.bsky.feed.post/new`,
            cid: 'new-cid',
        });
        expect(requests).toHaveLength(2);
        expect(requests[1].url).toBe('https://pds.example/xrpc/com.atproto.repo.applyWrites');
        const body = await requests[1].json();
        expect(body.writes).toHaveLength(3);
        expect(new Set(body.writes.map((x: { rkey: string }) => x.rkey)).size).toBe(1);
        expect(body.writes[0].value.facets).toEqual([
            {
                index: { byteStart: 5, byteEnd: 16 },
                features: [{ $type: 'app.bsky.richtext.facet#mention', did: 'did:plc:alice' }],
            },
        ]);
        expect(body.writes[1].value.allow).toEqual([{ $type: 'app.bsky.feed.threadgate#mentionRule' }]);
        expect(body.writes[2].value.embeddingRules).toEqual([{ $type: 'app.bsky.feed.postgate#disableRule' }]);
    });
});

describe('Bsky write cancellation', () => {
    it('does not send a write after cancellation during the prerequisite read', async () => {
        const controller = new AbortController();
        const transport = vi.fn(async () => {
            controller.abort();
            return post();
        });
        mocks.holder.agent = new BskyClient({ did, fetchHandler: transport });
        await expect(likeBskyPost('author_post', controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
        expect(transport).toHaveBeenCalledOnce();
    });
    it('passes cancellation to the avatar download and never writes the cancelled profile', async () => {
        const controller = new AbortController();
        responses.push(json({ cid: 'profile-cid', value: { $type: 'app.bsky.actor.profile', description: 'bio' } }));
        mocks.fetchBlob.mockImplementation(async (_url, options: RequestInit) => {
            expect(options.signal).toBe(controller.signal);
            controller.abort();
            options.signal?.throwIfAborted();
        });
        await expect(updateBskyProfile({ pfp: 'blob:avatar' }, controller.signal)).rejects.toMatchObject({
            name: 'AbortError',
        });
        expect(requests).toHaveLength(1);
    });
});

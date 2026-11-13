import { AttachmentType, PredictionPlatform, RestrictionType, Source } from '@dimensiondev/enums';
import { toUserClientToolInvocation } from '@dimensiondev/ui/userClientTools';
import { describe, expect, it } from 'vitest';

import { createDummyPost } from '#/helpers/createDummyPost.js';
import { createDummyProfile } from '#/helpers/createDummyProfile.js';
import {
    articleToChatClientTool,
    canAskChatAboutPost,
    canAskChatAboutProfile,
    channelToChatClientTool,
    perpsToChatClientTool,
    postToChatClientTool,
    predictionEventToChatClientTool,
    predictionTraderToChatClientTool,
    profileToChatClientTool,
    tokenToChatClientTool,
    walletToChatClientTool,
} from '#/helpers/toChatClientTool.js';
import type { Channel, Post, Profile } from '#/providers/types/SocialMedia.js';

function profile(source: Profile['source'], overrides: Partial<Profile> = {}): Profile {
    return {
        ...createDummyProfile(source),
        profileId: '3',
        handle: 'dwr.eth',
        displayName: 'Dan Romero',
        pfp: 'https://example.com/dwr.png',
        bio: 'Working on Farcaster',
        followerCount: 500_000,
        followingCount: 3_000,
        verified: false,
        ...overrides,
    };
}

function post(overrides: Partial<Post> = {}): Post {
    const base = createDummyPost(Source.Farcaster, 'gm -- world');
    return {
        ...base,
        postId: '0xabc123',
        author: profile(Source.Farcaster),
        timestamp: 1_700_000_000_000,
        stats: { comments: 3, mirrors: 4, reactions: 5 },
        metadata: {
            ...base.metadata,
            content: {
                content: 'gm -- world',
                attachments: [
                    { type: AttachmentType.Image, uri: 'https://example.com/1.png' },
                    { type: AttachmentType.Image, uri: 'http://example.com/insecure.png' },
                    { type: AttachmentType.Audio, uri: 'https://example.com/a.mp3' },
                ],
            },
        },
        ...overrides,
    };
}

const CHANNEL: Channel = {
    source: Source.Farcaster,
    id: 'base',
    name: 'Base',
    description: 'Onchain summer',
    imageUrl: 'https://example.com/base.png',
    url: '',
    parentUrl: '',
    followerCount: 100,
    timestamp: 0,
};

describe('postToChatClientTool', () => {
    it('builds a social-post payload the chat accepts', () => {
        const tool = postToChatClientTool(post());
        expect(tool).toEqual({
            name: '@firefly/social-post',
            payload: {
                source: 'farcaster',
                id: '0xabc123',
                author: { displayName: 'Dan Romero', handle: 'dwr.eth', avatar: 'https://example.com/dwr.png' },
                text: 'gm -- world',
                media: [{ url: 'https://example.com/1.png', kind: 'image' }],
                createdAt: 1_700_000_000_000,
                stats: { replies: 3, reposts: 4, likes: 5 },
            },
        });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });

    it('uses the Lens slug and truncates long text', () => {
        const tool = postToChatClientTool(
            post({ source: Source.Lens, postId: '0x01-0x02', slug: 'abc', author: profile(Source.Lens) }),
        );
        expect(tool.payload.id).toBe('abc');
        const long = postToChatClientTool(post({ metadata: { locale: 'en', content: { content: 'x'.repeat(6000) } } }));
        expect((long.payload.text as string).length).toBe(4001);
        expect(toUserClientToolInvocation(long)).not.toBeNull();
    });
});

describe('profileToChatClientTool', () => {
    it('builds a social-profile payload the chat accepts', () => {
        const tool = profileToChatClientTool(profile(Source.Twitter, { handle: '_foo', verified: true }));
        expect(tool.payload).toMatchObject({ source: 'twitter', handle: '_foo', verified: true });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });

    it('falls back to the profile id when there is no handle', () => {
        const tool = profileToChatClientTool(profile(Source.Farcaster, { handle: '', displayName: '' }));
        expect(tool.payload).toMatchObject({ handle: '3', displayName: '3' });
        expect(toUserClientToolInvocation(tool)).not.toBeNull();
    });
});

describe('channelToChatClientTool', () => {
    it('builds a social-channel payload the chat accepts', () => {
        const tool = channelToChatClientTool(CHANNEL);
        expect(tool.payload).toEqual({
            source: 'farcaster',
            id: 'base',
            name: 'Base',
            image: 'https://example.com/base.png',
            description: 'Onchain summer',
            followerCount: 100,
        });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });
});

describe('canAskChatAbout*', () => {
    it('hides restricted content', () => {
        expect(canAskChatAboutPost(post())).toBe(true);
        expect(canAskChatAboutPost(post({ isEncrypted: true }))).toBe(false);
        expect(canAskChatAboutPost(post({ author: profile(Source.Twitter, { protected: true }) }))).toBe(false);
        // Reply settings don't hide a post: every X post carries one.
        expect(canAskChatAboutPost(post({ restrictions: [RestrictionType.Everyone] }))).toBe(true);
        expect(canAskChatAboutPost(post({ restrictions: [RestrictionType.OnlyPeopleYouFollow] }))).toBe(true);
        expect(canAskChatAboutProfile(profile(Source.Twitter, { protected: true }))).toBe(false);
        expect(canAskChatAboutProfile(profile(Source.Lens))).toBe(true);
    });
});

describe('tokenToChatClientTool', () => {
    it('keys a CEX token by its CoinGecko id', () => {
        const tool = tokenToChatClientTool({ coingeckoId: 'bitcoin', symbol: 'btc' });
        expect(tool).toEqual({ name: '@firefly/token-card', payload: { coingecko_id: 'bitcoin', symbol: 'BTC' } });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });

    it('keys a DEX token by chain id and address, Solana included', () => {
        const tool = tokenToChatClientTool({
            chainId: 101,
            address: 'HMYd9tosnUXuNHmq7pXmoePRVBLBBjA3JBfydq6upump',
            symbol: 'SI276',
        });
        expect(tool.payload).toEqual({
            chain_id: 101,
            address: 'HMYd9tosnUXuNHmq7pXmoePRVBLBBjA3JBfydq6upump',
            symbol: 'SI276',
        });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });

    it('drops a symbol the card would reject', () => {
        expect(tokenToChatClientTool({ coingeckoId: 'bitcoin', symbol: 'not a ticker!' }).payload).toEqual({
            coingecko_id: 'bitcoin',
        });
    });
});

describe('walletToChatClientTool', () => {
    it('carries the address only, EVM or Solana', () => {
        for (const address of [
            '0x2117ae94a97d69b78cbc81b6680a62deb1955c26',
            '12jc1DzJpzbCDaKuM4brAKh9jcFry2TLG1FfGsL4ftCG',
        ]) {
            const tool = walletToChatClientTool(address);
            expect(tool).toEqual({ name: '@firefly/wallet-card', payload: { address } });
            expect(toUserClientToolInvocation(tool)).toEqual(tool);
        }
    });
});

describe('predictionEventToChatClientTool', () => {
    it('keys a Polymarket event by slug', () => {
        const tool = predictionEventToChatClientTool(PredictionPlatform.Polymarket, 'lol-kt-vit-2026-10-12', false);
        expect(tool).toEqual({
            name: '@firefly/prediction-event',
            payload: { platform: 'polymarket', id: 'lol-kt-vit-2026-10-12' },
        });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });

    it('marks a multi-market Opinion topic', () => {
        const tool = predictionEventToChatClientTool(PredictionPlatform.Opinion, '1234', true);
        expect(tool.payload).toEqual({ platform: 'opinion', id: '1234', multi: true });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });
});

describe('predictionTraderToChatClientTool', () => {
    it('keys a trader by platform and address', () => {
        const tool = predictionTraderToChatClientTool(
            PredictionPlatform.Polymarket,
            '0x2117ae94a97d69b78cbc81b6680a62deb1955c26',
        );
        expect(tool).toEqual({
            name: '@firefly/prediction-trader',
            payload: { platform: 'polymarket', address: '0x2117ae94a97d69b78cbc81b6680a62deb1955c26' },
        });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });
});

describe('articleToChatClientTool', () => {
    it('carries the article id only', () => {
        const tool = articleToChatClientTool('2a43a7493c5419a8e52524e7a9d6dbfe');
        expect(tool).toEqual({ name: '@firefly/article-card', payload: { id: '2a43a7493c5419a8e52524e7a9d6dbfe' } });
        expect(toUserClientToolInvocation(tool)).toEqual(tool);
    });
});

describe('perpsToChatClientTool', () => {
    it('carries the raw Hyperliquid market name', () => {
        for (const coin of ['BTC', 'xyz:TSLA']) {
            const tool = perpsToChatClientTool(coin);
            expect(tool).toEqual({ name: '@firefly/perps-card', payload: { coin } });
            expect(toUserClientToolInvocation(tool)).toEqual(tool);
        }
    });
});

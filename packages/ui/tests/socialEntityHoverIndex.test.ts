import { describe, expect, it } from 'vitest';

import { splitMarkdownWithClientTools } from '#/fireflyUi.js';
import {
    channelHoverCard,
    EMPTY_SOCIAL_ENTITY_HOVER_INDEX,
    indexSocialEntityCards,
    profileHoverCard,
} from '#/socialEntityHoverIndex.js';

function comment(name: string, json: string): string {
    return `<!-- firefly-ui\n\`\`\`${name}\n${json}\n\`\`\`\n-->`;
}

const PROFILE = comment(
    '@firefly/social-profile',
    JSON.stringify({
        source: 'twitter',
        handle: 'suji',
        displayName: 'Suji Yan',
        bio: 'Founder of Mask',
        followerCount: 12,
        followingCount: 3,
    }),
);

const CHANNEL = comment(
    '@firefly/social-channel',
    JSON.stringify({
        source: 'farcaster',
        id: 'base',
        name: 'Base',
        followerCount: 5,
    }),
);

describe('indexSocialEntityCards', () => {
    const index = indexSocialEntityCards(
        splitMarkdownWithClientTools(`See [Suji](https://firefly.social/profile/x/suji)\n\n${PROFILE}\n\n${CHANNEL}`),
    );

    it('matches an X profile link to a twitter card, ignoring handle case', () => {
        expect(index.profile('x', 'Suji')).toMatchObject({
            source: 'twitter',
            handle: 'suji',
            displayName: 'Suji Yan',
            bio: 'Founder of Mask',
            followerCount: 12,
        });
    });

    it('matches a club link to its channel card', () => {
        expect(index.channel('farcaster', 'Base')).toMatchObject({ id: 'base', name: 'Base', followerCount: 5 });
    });

    it('ignores other client tools', () => {
        const onlyChart = indexSocialEntityCards(
            splitMarkdownWithClientTools(
                comment('@firefly/price-chart', '{"ticker":"ETH","id":"ethereum","range":"7d"}'),
            ),
        );
        expect(onlyChart.profile('x', 'suji')).toBeUndefined();
        expect(onlyChart.channel('farcaster', 'base')).toBeUndefined();
    });
});

describe('profileHoverCard', () => {
    it('returns the agent card when the reply includes one', () => {
        const index = indexSocialEntityCards(splitMarkdownWithClientTools(PROFILE));
        const known = index.profile('x', 'suji');
        expect(profileHoverCard(index, 'x', 'suji', { displayName: 'link label' })).toBe(known);
    });

    it('falls back to the link label when the reply has no card', () => {
        expect(
            profileHoverCard(EMPTY_SOCIAL_ENTITY_HOVER_INDEX, 'x', 'suji', {
                displayName: ' Suji Yan ',
                avatar: 'https://example.com/a.png',
            }),
        ).toEqual({
            source: 'twitter',
            handle: 'suji',
            displayName: 'Suji Yan',
            avatar: 'https://example.com/a.png',
        });
    });

    it('uses the handle when the link has no label', () => {
        expect(profileHoverCard(EMPTY_SOCIAL_ENTITY_HOVER_INDEX, 'farcaster', 'vitalik.eth', {})).toEqual({
            source: 'farcaster',
            handle: 'vitalik.eth',
            displayName: 'vitalik.eth',
            avatar: undefined,
        });
    });
});

describe('channelHoverCard', () => {
    it('falls back to the link label when the reply has no card', () => {
        expect(
            channelHoverCard(EMPTY_SOCIAL_ENTITY_HOVER_INDEX, 'lens', 'firefly', {
                name: 'Firefly',
                image: 'https://example.com/c.png',
            }),
        ).toEqual({
            source: 'lens',
            id: 'firefly',
            name: 'Firefly',
            image: 'https://example.com/c.png',
        });
    });
});

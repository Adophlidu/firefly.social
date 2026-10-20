import { Source } from '@dimensiondev/enums';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

import { ChannelHoverCard } from '#/hover-card/ChannelHoverCard.js';
import type { HoverCardLinkProps } from '#/hover-card/HoverCardParts.js';
import { ProfileHoverCard, type ProfileHoverCardProps } from '#/hover-card/ProfileHoverCard.js';

// SVG imports resolve to data URLs under Vitest, which React cannot render as tags.
vi.mock('#/SocialSourceIcon.js', () => ({ SocialSourceIcon: () => null }));

function LinkComponent({ href, className, children }: HoverCardLinkProps) {
    return createElement('a', { href, className }, children);
}

const PROFILE: ProfileHoverCardProps = {
    source: Source.Farcaster,
    displayName: 'dankshard',
    handle: 'dankshard',
    href: '/profile/farcaster/1',
    followingCount: 278,
    followerCount: 30_200,
    LinkComponent,
};

function renderProfile(props: Partial<ProfileHoverCardProps> = {}) {
    return renderToStaticMarkup(createElement(ProfileHoverCard, { ...PROFILE, ...props }));
}

describe('ProfileHoverCard', () => {
    it('renders the handle, formatted counts and pluralized labels', () => {
        const html = renderProfile({ followerCount: 1 });

        expect(html).toContain('@dankshard');
        expect(html).toContain('278 </span><span class="text-secondary">Following');
        expect(html).toContain('1 </span><span class="text-secondary">Follower<');
    });

    it('omits the bio block when there is no bio', () => {
        expect(renderProfile()).not.toContain('line-clamp-3');
        expect(renderProfile({ bio: 'gm' })).toContain('line-clamp-3');
    });

    it('links the stats only when the source has follow-list pages', () => {
        expect(renderProfile()).not.toContain('href="/following"');

        const html = renderProfile({ followingHref: '/following', followersHref: '/followers' });
        expect(html).toContain('href="/following"');
        expect(html).toContain('href="/followers"');
    });

    it('renders the action slot', () => {
        expect(renderProfile({ action: createElement('button', null, 'Follow') })).toContain('<button>Follow</button>');
    });
});

describe('ChannelHoverCard', () => {
    it('labels the count by audience', () => {
        const render = (audience: 'followers' | 'likes' | 'members') =>
            renderToStaticMarkup(
                createElement(ChannelHoverCard, {
                    source: Source.Bsky,
                    name: 'Base',
                    href: '/channel/base',
                    followerCount: 2,
                    audience,
                    LinkComponent,
                }),
            );

        expect(render('likes')).toContain('Likes');
        expect(render('followers')).toContain('Followers');
        expect(render('members')).toContain('Members');
    });
});

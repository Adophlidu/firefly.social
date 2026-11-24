/// @vitest-environment jsdom
import { Source } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { ChannelAnchor } from '#/components/Posts/ChannelAnchor.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

const { getChannelById } = vi.hoisted(() => ({ getChannelById: vi.fn() }));

vi.mock('#/helpers/resolveSocialMediaProvider.js', () => ({
    resolveSocialMediaProvider: () => ({ getChannelById }),
}));
vi.mock('#/components/Channel/ChannelTippy.js', () => ({
    ChannelTippy: ({ children }: { children: ReactNode }) => children,
}));
vi.mock('#/components/Link.js', () => ({
    Link: ({ children, href }: { children: ReactNode; href: string }) => createElement('a', { href }, children),
}));
vi.mock('#/components/SocialSourceIcon.js', () => ({ SocialSourceIcon: () => null }));
vi.mock('#/helpers/getChannelUrl.js', () => ({ getChannelUrl: (channel: Channel) => `/club/lens/${channel.id}` }));

function lensChannel(overrides: Partial<Channel>): Channel {
    return {
        source: Source.Lens,
        id: '0xgroup',
        name: 'Builders',
        description: '',
        imageUrl: '',
        url: '',
        parentUrl: '',
        followerCount: 0,
        mutualFollowerCount: 0,
        timestamp: 0,
        __lazy__: true,
        ...overrides,
    } as Channel;
}

describe('ChannelAnchor', () => {
    let client: QueryClient;

    function renderAnchor(channel: Channel) {
        return render(createElement(QueryClientProvider, { client }, createElement(ChannelAnchor, { channel })));
    }

    beforeEach(() => {
        vi.clearAllMocks();
        client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    });
    afterEach(cleanup);

    test('renders a lazy channel from the post without fetching it', () => {
        renderAnchor(lensChannel({}));

        expect(screen.getByText('#Builders')).toBeTruthy();
        expect(getChannelById).not.toHaveBeenCalled();
    });

    test('fetches the channel when the post carried no name', async () => {
        getChannelById.mockResolvedValue(lensChannel({ name: 'Fetched club', __lazy__: false }));
        renderAnchor(lensChannel({ name: '' }));

        expect(await screen.findByText('#Fetched club')).toBeTruthy();
        expect(getChannelById).toHaveBeenCalledWith('0xgroup');
    });

    test('renders a complete channel as is', () => {
        renderAnchor(lensChannel({ name: 'Complete', __lazy__: false }));

        expect(screen.getByText('#Complete')).toBeTruthy();
        expect(getChannelById).not.toHaveBeenCalled();
    });
});

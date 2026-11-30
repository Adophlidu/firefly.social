// @vitest-environment jsdom

import { Source } from '@dimensiondev/enums';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { CollapsedFrames } from '#/components/Frame/CollapsedFrames.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { useExpandedMiniAppStore } from '#/store/useExpandedMiniAppStore.js';
import type { Frame } from '#/types/frame.js';

vi.mock('#/components/Frame/Layout.js', () => ({
    isFrameEnabled: () => true,
    FrameLayout: () => <div>frame-card</div>,
}));
vi.mock('#/components/Posts/FrameSwiper.js', () => ({ FrameSwiper: () => <div>frame-swiper</div> }));

const post = { source: Source.Farcaster, postId: '0xabc' } as Post;
const frame = (url: string) => ({ frame: { x_version: 1, url } as unknown as Frame, url });

afterEach(() => {
    cleanup();
    useExpandedMiniAppStore.setState({ expanded: {} });
});

describe('CollapsedFrames', () => {
    test('renders nothing until the post is expanded from the action bar', () => {
        render(<CollapsedFrames frames={[frame('https://a.xyz')]} post={post} />);
        expect(screen.queryByText('frame-card')).toBeNull();

        act(() => useExpandedMiniAppStore.getState().expand(post.source, post.postId));
        expect(screen.getByText('frame-card')).toBeTruthy();
    });

    test('expanding one post leaves other posts collapsed', () => {
        render(<CollapsedFrames frames={[frame('https://a.xyz')]} post={post} />);
        act(() => useExpandedMiniAppStore.getState().expand(post.source, '0xother'));
        expect(screen.queryByText('frame-card')).toBeNull();
    });

    test('several frames expand into the swiper', () => {
        useExpandedMiniAppStore.getState().expand(post.source, post.postId);
        render(<CollapsedFrames frames={[frame('https://a.xyz'), frame('https://b.xyz')]} post={post} />);
        expect(screen.getByText('frame-swiper')).toBeTruthy();
    });
});

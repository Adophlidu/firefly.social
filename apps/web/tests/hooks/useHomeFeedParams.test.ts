/// @vitest-environment jsdom

import { HomeTab, type SocialDiscoverSource, Source } from '@dimensiondev/enums';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useHomePostSourceParams } from '#/hooks/useHomeFeedParams.js';

const { location, replace } = vi.hoisted(() => ({
    location: { pathname: '/following/posts', search: 'source=farcaster' },
    replace: vi.fn(),
}));

vi.mock('next/navigation.js', () => ({
    usePathname: () => location.pathname,
    useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push: vi.fn(), replace }) }));

const AVAILABLE: SocialDiscoverSource[] = [Source.Farcaster, Source.Lens, Source.Bsky];

describe('useHomePostSourceParams', () => {
    beforeEach(() => {
        location.pathname = '/following/posts';
        location.search = 'source=farcaster';
        replace.mockClear();
    });

    test('keeps the feed source filter while the photo preview modal is open', () => {
        const { result, rerender } = renderHook(() => useHomePostSourceParams(HomeTab.Following, AVAILABLE));
        expect(result.current.sources).toEqual([Source.Farcaster]);

        location.pathname = '/post/farcaster/0xabc/photos/0';
        location.search = '';
        rerender();
        expect(result.current.sources).toEqual([Source.Farcaster]);
        expect(replace).not.toHaveBeenCalled();

        location.pathname = '/following/posts';
        location.search = 'source=farcaster';
        rerender();
        expect(result.current.sources).toEqual([Source.Farcaster]);
    });

    test('follows the URL on regular navigations', () => {
        const { result, rerender } = renderHook(() => useHomePostSourceParams(HomeTab.Following, AVAILABLE));

        location.search = 'source=lens';
        rerender();
        expect(result.current.sources).toEqual([Source.Lens]);
    });
});

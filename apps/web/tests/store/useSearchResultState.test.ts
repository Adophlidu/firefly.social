/// @vitest-environment jsdom

import { SearchType, Source } from '@dimensiondev/enums';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useSearchResultState } from '#/store/useSearchStore.js';

const { location } = vi.hoisted(() => ({ location: { pathname: '', search: '' } }));

vi.mock('@bprogress/next', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock('next/navigation.js', () => ({
    usePathname: () => location.pathname,
    useSearchParams: () => new URLSearchParams(location.search),
}));
vi.mock('nuqs', async (importOriginal) => ({
    ...(await importOriginal<typeof import('nuqs')>()),
    useQueryState: () => [new URLSearchParams(location.search).get('events_status') ?? 'active', vi.fn()],
}));

function visit(url: string) {
    const [pathname, search = ''] = url.split('?');
    location.pathname = pathname;
    location.search = search;
}

describe('useSearchResultState', () => {
    const slug = ['users'];

    beforeEach(() => visit('/search/users?q=firefly'));

    test.each(['/explore', '/search/x/posts?q=firefly', '/search/tokens?q=mask'])(
        'holds the search while %s is on screen',
        (url) => {
            const { result, rerender } = renderHook(() => useSearchResultState(slug));
            const left = result.current;
            expect(left).toMatchObject({ searchKeyword: 'firefly', searchType: SearchType.Profiles });

            visit(url);
            rerender();
            expect(result.current).toEqual(left);

            visit('/search/users?q=firefly');
            rerender();
            expect(result.current).toEqual(left);
        },
    );

    test('follows a new keyword on its own pathname', () => {
        const { result, rerender } = renderHook(() => useSearchResultState(slug));

        visit('/search/users?q=mask');
        rerender();
        expect(result.current.searchKeyword).toBe('mask');
    });

    test('matches a slug with a source', () => {
        visit('/search/farcaster/posts?q=firefly');
        const { result, rerender } = renderHook(() => useSearchResultState(['farcaster', 'posts']));

        visit('/search/farcaster/users?q=mask');
        rerender();
        expect(result.current).toMatchObject({
            searchKeyword: 'firefly',
            searchType: SearchType.Posts,
            source: Source.Farcaster,
        });
    });
});

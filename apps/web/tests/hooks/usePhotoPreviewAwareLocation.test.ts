/// @vitest-environment jsdom

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { usePhotoPreviewAwareLocation, usePhotoPreviewAwarePathname } from '#/hooks/usePhotoPreviewAwareLocation.js';

const { location } = vi.hoisted(() => ({
    location: { pathname: '/following/posts', search: 'source=farcaster' },
}));

vi.mock('next/navigation.js', () => ({
    usePathname: () => location.pathname,
    useSearchParams: () => new URLSearchParams(location.search),
}));

function navigate(pathname: string, search = '') {
    location.pathname = pathname;
    location.search = search;
}

describe('usePhotoPreviewAwareLocation', () => {
    beforeEach(() => navigate('/following/posts', 'source=farcaster'));

    test('keeps the page underneath while the photo preview is open', () => {
        const { result, rerender } = renderHook(() => usePhotoPreviewAwareLocation());

        navigate('/post/farcaster/0xabc/photos/0');
        rerender();
        expect(result.current.isPhotoPreview).toBe(true);
        expect(result.current.pathname).toBe('/following/posts');
        expect(result.current.searchParams.toString()).toBe('source=farcaster');

        navigate('/post/farcaster/0xabc/photos/1');
        rerender();
        expect(result.current.searchParams.toString()).toBe('source=farcaster');
    });

    test('recognizes a locale-prefixed preview', () => {
        const { result, rerender } = renderHook(() => usePhotoPreviewAwareLocation());

        navigate('/zh-Hans/post/farcaster/0xabc/photos/0');
        rerender();
        expect(result.current.isPhotoPreview).toBe(true);
        expect(result.current.pathname).toBe('/following/posts');
    });

    test('follows other navigations in the same render', () => {
        const { result, rerender } = renderHook(() => usePhotoPreviewAwareLocation());

        navigate('/following/posts', 'source=lens');
        rerender();
        expect(result.current.searchParams.toString()).toBe('source=lens');

        navigate('/post/farcaster/0xabc');
        rerender();
        expect(result.current.isPhotoPreview).toBe(false);
        expect(result.current.pathname).toBe('/post/farcaster/0xabc');
    });

    test('returns an empty location when mounted on the preview', () => {
        navigate('/post/farcaster/0xabc/photos/0');
        const { result } = renderHook(() => usePhotoPreviewAwareLocation());
        expect(result.current.pathname).toBe('');
        expect(result.current.searchParams.toString()).toBe('');
    });
});

describe('usePhotoPreviewAwarePathname', () => {
    beforeEach(() => navigate('/following/posts'));

    test('keeps the pathname underneath the preview', () => {
        const { result, rerender } = renderHook(() => usePhotoPreviewAwarePathname());

        navigate('/post/farcaster/0xabc/photos/0');
        rerender();
        expect(result.current).toBe('/following/posts');

        navigate('/explore');
        rerender();
        expect(result.current).toBe('/explore');
    });

    test('returns an empty pathname when mounted on the preview', () => {
        navigate('/post/farcaster/0xabc/photos/0');
        const { result } = renderHook(() => usePhotoPreviewAwarePathname());
        expect(result.current).toBe('');
    });
});

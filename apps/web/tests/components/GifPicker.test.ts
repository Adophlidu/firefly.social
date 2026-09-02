/// @vitest-environment jsdom

// `@dimensiondev/ui` has no jsdom/testing-library devDependencies of its own, so the
// render-level tests for the shared GifPicker live here, where that setup already exists.
import { GifPicker } from '@dimensiondev/ui/GifPicker';
import type { GifItem, GifPickerCategory, GifPickerResult, GifPickerTab } from '@dimensiondev/ui/gifPickerTypes';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { mediaState } = vi.hoisted(() => ({ mediaState: { isMedium: true } }));

vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({
    useIsMedium: () => mediaState.isMedium,
}));

vi.mock('@dimensiondev/assets/search.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/close.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/left-arrow.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/close-circle.svg', () => ({ default: () => null }));
vi.mock('@dimensiondev/assets/ghost.svg', () => ({ default: () => null }));

// VirtuosoGrid renders nothing without a measured viewport in jsdom; stand in for it
// so the item wiring (itemContent -> onSelect) stays assertable.
vi.mock('@dimensiondev/ui/GridListInPage', () => ({
    GridListInPage: <T>({
        queryResult,
        VirtualGridListProps,
    }: {
        queryResult: GifPickerResult<T>;
        VirtualGridListProps?: { itemContent?: (index: number, item: GifItem<T>) => unknown };
    }) =>
        createElement(
            'div',
            { 'data-testid': 'gif-grid' },
            queryResult.data.map((item, index) =>
                createElement('div', { key: item.id }, VirtualGridListProps?.itemContent?.(index, item) as ReactNode),
            ),
        ),
}));

interface RawGif {
    provider: string;
}

function createGif(id: string): GifItem<RawGif> {
    return {
        id,
        title: `gif ${id}`,
        previewUrl: `https://example.com/${id}-preview.gif`,
        originalUrl: `https://example.com/${id}.gif`,
        width: 120,
        height: 120,
        raw: { provider: 'klipy' },
    };
}

function createResult(items: Array<GifItem<RawGif>>, overrides?: Partial<GifPickerResult<RawGif>>) {
    return {
        data: items,
        hasNextPage: false,
        fetchNextPage: vi.fn(async () => undefined),
        isFetchingNextPage: false,
        isFetching: false,
        ...overrides,
    } satisfies GifPickerResult<RawGif>;
}

const TABS: GifPickerTab[] = [
    { id: 'gifs', label: 'GIFs', searchable: true },
    { id: 'emoji', label: 'Emoji', searchable: false },
];

const CATEGORIES: GifPickerCategory[] = [
    { id: 'trending', label: 'Trending' },
    { id: 'love', label: 'Love' },
];

function renderPicker(props: Partial<Parameters<typeof GifPicker<RawGif>>[0]> = {}) {
    const merged = {
        open: true,
        onClose: vi.fn(),
        query: '',
        onQueryChange: vi.fn(),
        result: createResult([createGif('a'), createGif('b')]),
        onSelect: vi.fn(),
        ...props,
    };
    render(createElement(GifPicker<RawGif>, merged));
    return merged;
}

afterEach(() => {
    mediaState.isMedium = true;
    cleanup();
    vi.clearAllMocks();
});

describe('GifPicker', () => {
    test('renders the default title, the search box and the injected GIFs', () => {
        renderPicker();

        expect(screen.getByText('GIFs')).toBeTruthy();
        expect(screen.getByRole('searchbox')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: /^gif / })).toHaveLength(2);
    });

    test('hides the tab bar until there is more than one tab', () => {
        renderPicker({ tabs: [TABS[0]], activeTabId: 'gifs' });

        expect(screen.queryByRole('button', { name: 'Emoji' })).toBeNull();
    });

    test('reports tab changes and drops the search box for a non-searchable tab', () => {
        const onTabChange = vi.fn();
        renderPicker({ tabs: TABS, activeTabId: 'gifs', onTabChange });

        fireEvent.click(screen.getByRole('button', { name: 'Emoji' }));
        expect(onTabChange).toHaveBeenCalledWith('emoji');

        cleanup();
        renderPicker({ tabs: TABS, activeTabId: 'emoji', onTabChange });
        expect(screen.queryByRole('searchbox')).toBeNull();
    });

    test('reports category changes and marks the active pill', () => {
        const onCategoryChange = vi.fn();
        renderPicker({ categories: CATEGORIES, activeCategoryId: 'trending', onCategoryChange });

        expect(screen.getByRole('button', { name: 'Trending' }).getAttribute('aria-pressed')).toBe('true');

        fireEvent.click(screen.getByRole('button', { name: 'Love' }));
        expect(onCategoryChange).toHaveBeenCalledWith('love');
    });

    test('hands the whole item, provider payload included, to onSelect', () => {
        const onSelect = vi.fn();
        renderPicker({ onSelect });

        fireEvent.click(screen.getByRole('button', { name: 'gif a' }));
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'a', raw: { provider: 'klipy' } }));
    });

    test('replaces the body with the error state and retries on demand when nothing loaded', () => {
        const onRetry = vi.fn();
        renderPicker({ errorText: 'GIFs could not be loaded', result: createResult([]), onRetry });

        expect(screen.getByText('GIFs could not be loaded')).toBeTruthy();
        expect(screen.queryByTestId('gif-grid')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        expect(onRetry).toHaveBeenCalledOnce();
    });

    test('keeps the loaded grid when a later page fails mid-scroll', () => {
        renderPicker({ errorText: 'GIFs could not be loaded', onRetry: vi.fn() });

        expect(screen.getByTestId('gif-grid')).toBeTruthy();
        expect(screen.queryByText('GIFs could not be loaded')).toBeNull();
    });

    test('renders nothing while closed', () => {
        const { container } = render(
            createElement(GifPicker<RawGif>, {
                open: false,
                onClose: vi.fn(),
                query: '',
                onQueryChange: vi.fn(),
                result: createResult([createGif('a')]),
                onSelect: vi.fn(),
            }),
        );

        expect(container.textContent).toBe('');
        expect(screen.queryByTestId('gif-grid')).toBeNull();
    });

    test('falls back to the empty tile when a thumbnail url is dead', () => {
        renderPicker();

        const image = screen.getAllByRole('img')[0];
        fireEvent.error(image);

        // The cell stays clickable; only the broken glyph goes away.
        expect(screen.queryAllByRole('img')).toHaveLength(1);
        expect(screen.getByRole('button', { name: 'gif b' })).toBeTruthy();
    });

    test('falls back to an empty state once a search settles with no results', () => {
        renderPicker({ query: 'nothing', result: createResult([]) });

        expect(screen.getByText('No GIFs found')).toBeTruthy();
    });

    test('shows recents only while the search box is empty', () => {
        const onSelect = vi.fn();
        renderPicker({ recentGifs: [createGif('r')], onSelect });

        expect(screen.getByText('Recents')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'gif r' }));
        expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'r' }));

        cleanup();
        renderPicker({ recentGifs: [createGif('r')], query: 'cat' });
        expect(screen.queryByText('Recents')).toBeNull();
    });

    test('renders in the mobile bottom sheet below the medium breakpoint', () => {
        mediaState.isMedium = false;
        renderPicker();

        expect(screen.getByText('GIFs')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: /^gif / })).toHaveLength(2);
    });
});

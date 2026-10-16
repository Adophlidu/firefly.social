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

    test('centers the picker in a modal by default', () => {
        renderPicker();

        expect(document.querySelector('[aria-modal="true"]')).toBeTruthy();
    });
});

describe('GifPicker (anchored)', () => {
    test('drops the modal wrapper but keeps the whole picker on medium screens', () => {
        renderPicker({ variant: 'anchored' });

        // No dialog overlay: the panel is positioned against the caller's anchor instead.
        expect(document.querySelector('[aria-modal="true"]')).toBeNull();
        expect(screen.getByText('GIFs')).toBeTruthy();
        expect(screen.getByRole('searchbox')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: /^gif / })).toHaveLength(2);
    });

    test('labels the panel with its title and closes from the header button', () => {
        const { onClose } = renderPicker({ variant: 'anchored' });

        const panel = screen.getByRole('dialog');
        expect(panel.getAttribute('aria-labelledby')).toBe(screen.getByText('GIFs').id);

        fireEvent.click(screen.getByRole('button', { name: 'Close' }));
        expect(onClose).toHaveBeenCalledOnce();
    });

    test('closes on Escape and on a click outside, but not on a click inside', () => {
        const { onClose } = renderPicker({ variant: 'anchored' });

        fireEvent.mouseDown(screen.getByRole('dialog'));
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.mouseDown(document.body);
        expect(onClose).toHaveBeenCalledOnce();

        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(2);
    });

    test('leaves an Escape another layer already handled alone', () => {
        const { onClose } = renderPicker({ variant: 'anchored' });

        // The open attachment menu handles Escape first and marks the event; collapsing the
        // picker on the same keypress would close both at once.
        const handled = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
        handled.preventDefault();
        document.dispatchEvent(handled);
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledOnce();
    });

    test('takes focus on open and hands it back on close', () => {
        const trigger = document.createElement('button');
        document.body.append(trigger);
        trigger.focus();

        const onClose = vi.fn();
        const props = {
            variant: 'anchored',
            onClose,
            query: '',
            onQueryChange: vi.fn(),
            result: createResult([createGif('a')]),
            onSelect: vi.fn(),
        } as const;

        const { rerender } = render(createElement(GifPicker<RawGif>, { ...props, open: true }));
        expect(document.activeElement).toBe(screen.getByRole('dialog'));

        rerender(createElement(GifPicker<RawGif>, { ...props, open: false }));
        expect(document.activeElement).toBe(trigger);

        trigger.remove();
    });

    test('does not treat its own trigger as an outside click', () => {
        // Without the exclusion the trigger's mousedown closes the panel before its click can
        // toggle it, so the picker blinks and reopens instead of closing.
        const trigger = document.createElement('button');
        document.body.append(trigger);

        const { onClose } = renderPicker({ variant: 'anchored', anchorTriggerRef: { current: trigger } });

        fireEvent.mouseDown(trigger);
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.mouseDown(document.body);
        expect(onClose).toHaveBeenCalledOnce();

        trigger.remove();
    });

    test('excludes every trigger when given several', () => {
        const menu = document.createElement('div');
        const item = document.createElement('button');
        const inside = document.createElement('span');
        menu.append(inside);
        document.body.append(menu, item);

        const { onClose } = renderPicker({
            variant: 'anchored',
            anchorTriggerRef: [{ current: menu }, { current: item }],
        });

        fireEvent.mouseDown(item);
        // A descendant of an excluded node counts as excluded too.
        fireEvent.mouseDown(inside);
        expect(onClose).not.toHaveBeenCalled();

        fireEvent.mouseDown(document.body);
        expect(onClose).toHaveBeenCalledOnce();

        menu.remove();
        item.remove();
    });

    test('stops excluding the trigger once the picker is closed', () => {
        const trigger = document.createElement('button');
        document.body.append(trigger);
        const onClose = vi.fn();
        const props = {
            variant: 'anchored',
            anchorTriggerRef: { current: trigger },
            onClose,
            query: '',
            onQueryChange: vi.fn(),
            result: createResult([createGif('a')]),
            onSelect: vi.fn(),
        } as const;

        const { rerender } = render(createElement(GifPicker<RawGif>, { ...props, open: true }));
        rerender(createElement(GifPicker<RawGif>, { ...props, open: false }));

        // A live trigger ref must not keep the hook running for a picker that is already gone.
        fireEvent.mouseDown(document.body);
        expect(onClose).not.toHaveBeenCalled();

        trigger.remove();
    });

    test('keeps the bottom sheet below the medium breakpoint', () => {
        mediaState.isMedium = false;
        renderPicker({ variant: 'anchored' });

        expect(document.querySelector('[aria-modal="true"]')).toBeTruthy();
        expect(screen.getAllByRole('button', { name: /^gif / })).toHaveLength(2);
    });

    test('leaves no listener behind once closed', () => {
        const onClose = vi.fn();
        const { rerender } = render(
            createElement(GifPicker<RawGif>, {
                open: true,
                variant: 'anchored',
                onClose,
                query: '',
                onQueryChange: vi.fn(),
                result: createResult([createGif('a')]),
                onSelect: vi.fn(),
            }),
        );

        rerender(
            createElement(GifPicker<RawGif>, {
                open: false,
                variant: 'anchored',
                onClose,
                query: '',
                onQueryChange: vi.fn(),
                result: createResult([createGif('a')]),
                onSelect: vi.fn(),
            }),
        );

        fireEvent.mouseDown(document.body);
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).not.toHaveBeenCalled();
    });
});

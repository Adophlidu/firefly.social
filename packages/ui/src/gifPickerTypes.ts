import type { InfiniteQueryResultLike } from '@dimensiondev/ui/GridListInPage';
import type { ReactNode } from 'react';

/**
 * A provider-neutral GIF, as rendered by `GifPicker`.
 *
 * `raw` carries the provider-specific payload (a Giphy `IGif`, a Klipy item, a
 * `MediaSource` tag, …) untouched, so the app that supplied the item gets it
 * back verbatim from `onSelect` without the shared component knowing any
 * provider shape.
 */
export interface GifItem<T = unknown> {
    id: string;
    title?: string;
    previewUrl: string;
    originalUrl: string;
    width: number;
    height: number;
    raw: T;
}

/** A top-level media tab (e.g. Giphy's GIFs / Stickers / Text / Emoji). */
export interface GifPickerTab {
    id: string;
    label: ReactNode;
    /** `false` hides the search box while this tab is active (Giphy's Emoji tab has no search). */
    searchable: boolean;
}

/** A quick-filter pill (e.g. Trending / Love / Happy). What it filters to is the app's business. */
export interface GifPickerCategory {
    id: string;
    label: ReactNode;
    /** Shown instead of the label on narrow viewports, where a full pill row overflows. */
    icon?: ReactNode;
}

/**
 * Pages of GIFs injected by the app.
 *
 * Structurally identical to a TanStack `useInfiniteQuery` result whose `select`
 * flattens the pages, but declared as a duck type so `packages/ui` never depends
 * on `@tanstack/react-query`.
 */
export type GifPickerResult<T = unknown> = InfiniteQueryResultLike<GifItem<T>>;

/** Which of the mutually exclusive body states the picker shows. */
export type GifPickerView = 'error' | 'loading' | 'empty' | 'list';

export interface ResolveGifPickerViewOptions {
    /** Non-empty text means the app's request failed. */
    errorText?: string | null;
    isFetching: boolean;
    itemCount: number;
}

/**
 * Loaded GIFs always win: a failing next page must not replace the pages the
 * viewer is already scrolling — scrolling on retries it. The error state is for
 * having nothing to show. An empty list with a request in flight is the first
 * load rather than "no results".
 */
export function resolveGifPickerView({ errorText, isFetching, itemCount }: ResolveGifPickerViewOptions): GifPickerView {
    if (itemCount > 0) return 'list';
    if (errorText) return 'error';
    return isFetching ? 'loading' : 'empty';
}

/** A single tab is the implicit default, so the bar only earns its space from two tabs up. */
export function shouldShowGifPickerTabs(tabs: readonly GifPickerTab[] | undefined): boolean {
    return (tabs?.length ?? 0) > 1;
}

/** The search box belongs to the active tab; an unknown/absent tab keeps it visible. */
export function isGifPickerTabSearchable(tabs: readonly GifPickerTab[] | undefined, activeTabId: string | undefined) {
    const activeTab = tabs?.find((tab) => tab.id === activeTabId);
    return activeTab ? activeTab.searchable : true;
}

export interface ShouldShowGifPickerRecentsOptions<T> {
    recentGifs: ReadonlyArray<GifItem<T>> | undefined;
    query: string;
}

/** Recents are noise once the user types, so they only show on the unsearched view. */
export function shouldShowGifPickerRecents<T>({ recentGifs, query }: ShouldShowGifPickerRecentsOptions<T>): boolean {
    return !query.trim() && !!recentGifs?.length;
}

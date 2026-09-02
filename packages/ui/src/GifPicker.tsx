'use client';

import SearchIcon from '@dimensiondev/assets/search.svg';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import {
    type GifItem,
    type GifPickerCategory,
    type GifPickerResult,
    type GifPickerTab,
    isGifPickerTabSearchable,
    resolveGifPickerView,
    shouldShowGifPickerRecents,
    shouldShowGifPickerTabs,
} from '@dimensiondev/ui/gifPickerTypes';
import { GridListInPage } from '@dimensiondev/ui/GridListInPage';
import { Loading } from '@dimensiondev/ui/Loading';
import { Modal } from '@dimensiondev/ui/Modal';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Popover } from '@dimensiondev/ui/Popover';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useCallback, useState } from 'react';
import type { GridItemProps, GridListProps } from 'react-virtuoso';

interface GifPickerCellProps<T> {
    item: GifItem<T>;
    onSelect: (item: GifItem<T>) => void;
    className?: string;
}

function GifPickerCellInner<T>({ item, onSelect, className }: GifPickerCellProps<T>) {
    // A recent picked months ago can outlive its thumbnail; show the empty tile
    // rather than the browser's broken-image glyph.
    const [isBroken, setIsBroken] = useState(false);

    return (
        <button
            type="button"
            className={classNames('bg-lightBg w-full overflow-hidden rounded-xl', className ?? 'h-36')}
            onClick={() => onSelect(item)}
        >
            {isBroken ? null : (
                <>
                    {/* GIF CDNs are not on any Next.js image allowlist, and this package must stay framework-free. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                        src={item.previewUrl}
                        alt={item.title ?? ''}
                        loading="lazy"
                        className="size-full object-cover"
                        onError={() => setIsBroken(true)}
                    />
                </>
            )}
        </button>
    );
}

const GifPickerCell = memo(GifPickerCellInner) as typeof GifPickerCellInner;

interface PillRowItem {
    id: string;
    label: ReactNode;
    /** Replaces the label below the md breakpoint, where a full row would overflow. */
    icon?: ReactNode;
}

interface PillRowProps {
    items: readonly PillRowItem[];
    activeId?: string;
    className?: string;
    onSelect?: (id: string) => void;
}

/** The scrollable pill bar behind both the tab row and the category row. */
function PillRow({ items, activeId, className, onSelect }: PillRowProps) {
    return (
        <div
            className={classNames(
                'no-scrollbar bg-lightBg w-fit max-w-full shrink-0 overflow-x-auto rounded-3xl px-4 py-1 whitespace-nowrap',
                className,
            )}
        >
            {items.map((item) => {
                const isActive = item.id === activeId;
                return (
                    <ClickableButton
                        key={item.id}
                        aria-pressed={isActive}
                        className={classNames(
                            'rounded-full text-base leading-7 font-bold',
                            item.icon
                                ? 'mx-1 inline-flex size-7 items-center justify-center md:mx-0 md:w-auto md:px-4'
                                : 'inline-block h-7 px-4',
                            {
                                'bg-lightBottom text-black dark:text-white': isActive,
                                'text-second': !isActive,
                            },
                        )}
                        onClick={() => onSelect?.(item.id)}
                    >
                        {item.icon ? <span className="md:hidden">{item.icon}</span> : null}
                        {/* Keeps the label as the accessible name even where the icon replaces it. */}
                        <span className={classNames({ 'sr-only md:not-sr-only': !!item.icon })}>{item.label}</span>
                    </ClickableButton>
                );
            })}
        </div>
    );
}

function GifGridList({ className, children, ...rest }: GridListProps) {
    return (
        <div {...rest} className={classNames('grid grid-cols-2 content-start gap-2 md:grid-cols-3', className)}>
            {children}
        </div>
    );
}

function GifGridItem({ children, ...rest }: GridItemProps) {
    return <div {...rest}>{children}</div>;
}

const GIF_GRID_COMPONENTS = {
    List: GifGridList,
    Item: GifGridItem,
};

export interface GifPickerProps<T = unknown> {
    open: boolean;
    onClose: () => void;
    /** Defaults to "GIFs". */
    title?: ReactNode;
    /** The tab bar is hidden unless there are at least two tabs. */
    tabs?: readonly GifPickerTab[];
    activeTabId?: string;
    onTabChange?: (tabId: string) => void;
    /** The pill row is hidden when omitted or empty. */
    categories?: readonly GifPickerCategory[];
    activeCategoryId?: string;
    onCategoryChange?: (categoryId: string) => void;
    /** Controlled search text. Debouncing before querying is the app's job. */
    query: string;
    onQueryChange: (query: string) => void;
    result: GifPickerResult<T>;
    /** Rendered above the grid while the search box is empty. */
    recentGifs?: ReadonlyArray<GifItem<T>>;
    onSelect: (item: GifItem<T>) => void;
    /** Non-empty replaces the body with the error state. */
    errorText?: string | null;
    onRetry?: () => void;
    emptyText?: ReactNode;
    /** Pinned under the pill row — where a provider that requires attribution puts it. */
    footer?: ReactNode;
}

function GifPickerInner<T>({
    open,
    onClose,
    title,
    tabs,
    activeTabId,
    onTabChange,
    categories,
    activeCategoryId,
    onCategoryChange,
    query,
    onQueryChange,
    result,
    recentGifs,
    onSelect,
    errorText,
    onRetry,
    emptyText,
    footer,
}: GifPickerProps<T>) {
    const isMedium = useIsMedium();

    const view = resolveGifPickerView({
        errorText,
        isFetching: result.isFetching,
        itemCount: result.data.length,
    });
    const showTabs = shouldShowGifPickerTabs(tabs);
    const showSearch = isGifPickerTabSearchable(tabs, activeTabId);
    const showRecents = shouldShowGifPickerRecents({ recentGifs, query });

    const itemContent = useCallback(
        (_: number, item: GifItem<T>) => <GifPickerCell item={item} onSelect={onSelect} />,
        [onSelect],
    );

    // Callers mount the picker only while it is open; bail out before building
    // the tree for anything that keeps it mounted.
    if (!open) return null;

    const resolvedTitle = title ?? <Trans>GIFs</Trans>;

    const content = (
        <div className="flex min-h-0 flex-1 flex-col px-3 pb-3">
            {showTabs && tabs ? (
                <PillRow items={tabs} activeId={activeTabId} className="mb-3" onSelect={onTabChange} />
            ) : null}

            {showSearch ? (
                <div className="bg-lightBg text-main mb-3 flex shrink-0 items-center rounded-xl pl-3">
                    <SearchIcon width={18} height={18} className="text-primaryMain shrink-0" />
                    <div className="min-w-0 flex-1">
                        <SearchInput
                            value={query}
                            onChange={(event) => onQueryChange(event.currentTarget.value)}
                            onClear={() => onQueryChange('')}
                        />
                    </div>
                </div>
            ) : null}

            {showRecents ? (
                <div className="mb-3 shrink-0">
                    <p className="text-second mb-1.5 text-xs font-bold">
                        <Trans>Recents</Trans>
                    </p>
                    <div className="no-scrollbar flex gap-2 overflow-x-auto">
                        {recentGifs?.map((item) => (
                            <div key={item.id} className="w-24 shrink-0">
                                <GifPickerCell item={item} onSelect={onSelect} className="h-24" />
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}

            {view === 'error' ? (
                <div className="text-second flex flex-1 flex-col items-center justify-center gap-3 text-sm">
                    {errorText}
                    {onRetry ? (
                        <button
                            type="button"
                            className="bg-lightBg text-main rounded-xl px-4 py-2 font-bold"
                            onClick={onRetry}
                        >
                            <Trans>Retry</Trans>
                        </button>
                    ) : null}
                </div>
            ) : view === 'loading' ? (
                <div className="flex flex-1 items-center justify-center">
                    <Loading minHeight={0} />
                </div>
            ) : view === 'empty' ? (
                <div className="flex flex-1 items-center justify-center">
                    <NoResultsFallback size="sm" message={emptyText ?? <Trans>No GIFs found</Trans>} />
                </div>
            ) : (
                <GridListInPage<GifItem<T>>
                    hiddenFooter
                    noResultsFallbackRequired={false}
                    queryResult={result}
                    className="no-scrollbar min-h-0 flex-1"
                    VirtualGridListProps={{
                        useWindowScroll: false,
                        className: 'no-scrollbar h-full',
                        components: GIF_GRID_COMPONENTS,
                        itemContent,
                    }}
                />
            )}

            {categories?.length ? (
                <PillRow items={categories} activeId={activeCategoryId} className="mt-3" onSelect={onCategoryChange} />
            ) : null}

            {footer ? <div className="mt-2 shrink-0">{footer}</div> : null}
        </div>
    );

    if (isMedium) {
        return (
            <Modal
                open={open}
                size="md"
                className="h-[min(680px,calc(100vh-32px))]"
                title={resolvedTitle}
                enableClose
                disableDialogClose={false}
                panelClassName="flex min-h-0 flex-1 flex-col overflow-hidden !p-0 !pt-0"
                onClose={onClose}
            >
                {content}
            </Modal>
        );
    }

    return (
        <Popover
            open={open}
            enableOverflow={false}
            dialogPanelClassName="!inset-x-3 !bottom-2 !p-0 !pt-8"
            onClose={onClose}
        >
            <div className="flex h-[min(680px,75dvh)] min-h-0 flex-col overflow-hidden">
                <ModalTitle title={resolvedTitle} onClose={onClose} />
                {content}
            </div>
        </Popover>
    );
}

/** `memo` erases the generic, so the cast restores the call signature apps need for `onSelect`. */
export const GifPicker = memo(GifPickerInner) as typeof GifPickerInner;

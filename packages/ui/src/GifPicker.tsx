'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { type ClickOutsideRef, toClickOutsideRefs, useOnClickOutside } from '@dimensiondev/hooks/useOnClickOutside';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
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
import { memo, type ReactNode, useCallback, useEffect, useId, useRef, useState } from 'react';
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
                'no-scrollbar bg-lightBg w-fit max-w-full shrink-0 overflow-x-auto whitespace-nowrap rounded-3xl px-4 py-1',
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
                            'rounded-full text-base font-bold leading-7',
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
    /**
     * Desktop form factor. `modal` (the default) centers the picker over the page, which is
     * what a compose dialog wants. `anchored` drops the overlay and renders the panel above
     * its trigger instead — the chat-composer form factor, and the only one that reads right
     * inside an iframe, where a centered modal centers in the frame rather than on the page.
     * The caller owns the anchor: the panel is absolutely positioned, so it needs a
     * `relative` ancestor wrapping the trigger. Below the md breakpoint both variants use the
     * same bottom sheet.
     */
    variant?: 'modal' | 'anchored';
    /**
     * Nodes that open or toggle the picker, one ref or several. A click on (or inside) any of
     * them does not count as a click outside, so the trigger's own `mousedown` cannot close
     * the panel before its `click` runs — without this, a trigger that toggles would close and
     * immediately reopen the picker, losing the search text and flickering. Only meaningful
     * with `variant: 'anchored'`; the modal and the bottom sheet dismiss themselves.
     */
    anchorTriggerRef?: ClickOutsideRef | readonly ClickOutsideRef[];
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
    variant = 'modal',
    anchorTriggerRef,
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
    const titleId = useId();
    const panelRef = useRef<HTMLDivElement>(null);
    const isAnchoredPanel = open && isMedium && variant === 'anchored';
    // Read through a ref so a caller's inline `onClose` does not re-subscribe the listeners
    // below on every keystroke — the same shape useOnClickOutside uses internally.
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    // Dismissal the Modal and the bottom sheet get from headlessui. Only the anchored panel
    // takes this ref, so in the other two the ref stays null and the hook does nothing.
    // The trigger refs join in only while that panel is up: a trigger stays mounted after the
    // picker closes, and a live node in the list would keep the hook running (it stands down
    // only once every ref is null) and close an already-closed picker.
    const triggerRefs = isAnchoredPanel && anchorTriggerRef ? toClickOutsideRefs(anchorTriggerRef) : [];
    useOnClickOutside([panelRef, ...triggerRefs], onClose);

    useEffect(() => {
        if (!isAnchoredPanel) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            // A headlessui layer above the picker (the open attachment menu, say) handles Escape
            // first and marks it; closing the picker on the same keypress would collapse both.
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            onCloseRef.current();
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isAnchoredPanel]);

    // Minimal focus handling, not a trap: the panel takes focus so the keyboard lands inside it
    // (and Escape reaches the handler above), and hands it back to whatever opened it.
    useEffect(() => {
        if (!isAnchoredPanel) return;

        const previouslyFocused = document.activeElement;
        panelRef.current?.focus({ preventScroll: true });

        return () => {
            // The trigger may be gone by now (a menu item that unmounted with its menu).
            if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
                previouslyFocused.focus({ preventScroll: true });
            }
        };
    }, [isAnchoredPanel]);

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

    if (isAnchoredPanel) {
        // 60dvh keeps the panel inside the viewport — and inside a clipping composer column —
        // without measuring anything: it always fits in the space above its trigger.
        return (
            <div
                ref={panelRef}
                role="dialog"
                aria-labelledby={titleId}
                tabIndex={-1}
                className="border-line bg-lightBottom dark:bg-darkBottom shadow-popover z-modal absolute bottom-full left-0 mb-2 flex h-[min(480px,60dvh)] w-[min(400px,calc(100vw-32px))] flex-col overflow-hidden rounded-xl border"
            >
                <div className="flex shrink-0 items-center justify-between gap-2 px-3 pb-2 pt-3">
                    <span id={titleId} className="text-main truncate text-base font-bold leading-snug">
                        {resolvedTitle}
                    </span>
                    <CloseButton size={20} onClick={onClose} />
                </div>
                {content}
            </div>
        );
    }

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

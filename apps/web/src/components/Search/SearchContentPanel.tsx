'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { NoResultsFallback, type NoResultsFallbackProps } from '@dimensiondev/ui/NoResultsFallback';
import { SearchInput } from '@dimensiondev/ui/SearchInput';
import { cn } from '@dimensiondev/utils/cn';
import { MenuButton as HeadlessMenuButton, MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { type PropsWithChildren, type ReactNode, useEffect, useRef, useState } from 'react';

interface FilterPopoverProps<F> {
    placeholder?: ReactNode;
    data: F[];
    selected?: F;
    popoverClassName?: string;
    isSelected?: (item: F, current: F) => boolean;
    onSelected: (item?: F) => void;
    itemRenderer: (item: F, isTag?: boolean) => ReactNode;
}

interface SearchContentPanelProps<T, F = never> {
    showFilter?: boolean;
    isLoading?: boolean;
    placeholder?: string;
    filterProps?: FilterPopoverProps<F>;
    keyword: string;
    onSearch: (searchText: string) => void;
    data: T[];
    fallbackProps?: NoResultsFallbackProps;
    itemRenderer?: (item: T) => ReactNode;
    onSelected?: (selected: T) => void;
    listKey?: (item: T) => string;
    isSelected?: (item: T) => boolean;
}

export function FilterPopover<F>({
    placeholder,
    data,
    selected,
    popoverClassName,
    isSelected,
    onSelected,
    itemRenderer,
}: FilterPopoverProps<F>) {
    useEffect(() => {
        if (selected && data) {
            const index = data.findIndex((item) => isSelected?.(item, selected));
            // data changed, but selected item is not in the list, so reset selected
            if (index === -1) onSelected();
        }
    }, [selected, data, isSelected, onSelected]);

    const options = [
        ...(placeholder ? [{ key: 'all', item: undefined, label: placeholder, checked: !selected }] : []),
        ...data.map((item, index) => ({
            key: index,
            item,
            label: itemRenderer(item),
            checked: selected !== undefined && (isSelected?.(item, selected) ?? false),
        })),
    ];

    return (
        <MoreActionMenu
            className="shrink-0"
            menuButton={
                <HeadlessMenuButton className="group flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-lightLineSecond px-3 text-sm font-medium text-main outline-none transition-colors hover:bg-bg data-[open]:bg-bg">
                    {selected !== undefined ? itemRenderer(selected, true) : placeholder}
                    <ChevronDownIcon className="size-4 shrink-0 text-secondary transition-transform group-data-[open]:rotate-180" />
                </HeadlessMenuButton>
            }
        >
            <MenuGroup
                anchor="bottom start"
                className={cn(
                    'no-scrollbar mt-1 max-h-[275px] min-w-48 gap-0 overflow-y-auto py-1 md:max-h-[370px]',
                    popoverClassName,
                )}
            >
                {options.map(({ key, item, label, checked }) => (
                    <MenuItem key={key}>
                        {({ close }) => (
                            <MenuButton
                                className="h-10 w-full shrink-0 justify-between gap-4 space-x-0 text-sm font-medium text-main"
                                onClick={() => {
                                    close();
                                    if (!checked) onSelected(item);
                                }}
                            >
                                {label}
                                {checked ? <CheckIcon className="size-4 shrink-0 text-highlight" /> : null}
                            </MenuButton>
                        )}
                    </MenuItem>
                ))}
            </MenuGroup>
        </MoreActionMenu>
    );
}

export function SearchContentPanel<T, F = void>({
    showFilter = true,
    isLoading,
    filterProps,
    placeholder,
    children,
    itemRenderer,
    keyword,
    onSearch,
    data,
    fallbackProps,
    onSelected,
    listKey,
    isSelected,
}: PropsWithChildren<SearchContentPanelProps<T, F>>) {
    const [selectedFilter, setSelectedFilter] = useState<F>();
    const listRef = useRef<HTMLDivElement>(null);

    const selectedIndex = data.findIndex((item) => isSelected?.(item)) ?? -1;

    useEffect(() => {
        // Scroll to the first selected item
        if (selectedIndex >= 0 && listRef.current) {
            const selectedEl = listRef.current.children[selectedIndex];
            selectedEl?.scrollIntoView({ block: 'center' });
        }
    }, [data, selectedIndex]);

    return (
        <div className="flex size-full flex-col">
            <div className="flex items-center gap-2.5">
                {showFilter && filterProps ? (
                    <FilterPopover
                        {...filterProps}
                        selected={filterProps.selected ?? selectedFilter}
                        onSelected={filterProps.onSelected ?? setSelectedFilter}
                    />
                ) : null}
                <div className="flex-1 rounded-lg !border border-transparent !bg-lightBg transition-all focus-within:border-highlight">
                    <SearchInput
                        placeholder={placeholder}
                        className="h-10 !py-1.5 px-3"
                        iconClassName="!text-highlight"
                        value={keyword}
                        onChange={(event) => onSearch(event.currentTarget.value)}
                        onClear={() => onSearch('')}
                    />
                </div>
            </div>
            <div ref={listRef} className="no-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto">
                {isLoading ? (
                    <div className="flex h-full items-center justify-center">
                        <LoadingIcon />
                    </div>
                ) : data.length ? (
                    itemRenderer ? (
                        data.map((item, i) => (
                            <div
                                key={listKey ? listKey(item) : i}
                                onClick={() => onSelected?.(item)}
                                className="cursor-pointer rounded-lg hover:bg-lightBg"
                            >
                                {itemRenderer(item)}
                            </div>
                        ))
                    ) : null
                ) : (
                    <NoResultsFallback
                        message={<Trans>There is no data available to select.</Trans>}
                        {...fallbackProps}
                    />
                )}
                {children}
            </div>
        </div>
    );
}

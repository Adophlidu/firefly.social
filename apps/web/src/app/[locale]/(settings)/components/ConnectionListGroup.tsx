'use client';

import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { AnimatePresence } from 'framer-motion';
import { type ReactNode, useState } from 'react';

// Rows shown per group before "Show more".
const COLLAPSED_LIMIT = 5;

interface ConnectionListGroupProps<T> {
    id: string;
    icon: ReactNode;
    title: ReactNode;
    items: T[];
    /** Group size before search filtering. */
    total: number;
    searching: boolean;
    renderItem: (item: T) => ReactNode;
}

export function ConnectionListGroup<T>({
    id,
    icon,
    title,
    items,
    total,
    searching,
    renderItem,
}: ConnectionListGroupProps<T>) {
    const [collapsed, setCollapsed] = useState(false);
    const [expanded, setExpanded] = useState(false);

    // Search results are always shown in full.
    const limited = !searching && !expanded && items.length > COLLAPSED_LIMIT;
    const visibleItems = limited ? items.slice(0, COLLAPSED_LIMIT) : items;
    const hiddenCount = items.length - COLLAPSED_LIMIT;

    return (
        <section className="flex w-full flex-col gap-2">
            <ClickableButton
                className="flex w-full items-center gap-2 py-1 text-left"
                aria-expanded={!collapsed}
                aria-controls={id}
                onClick={() => setCollapsed((x) => !x)}
            >
                {icon}
                <span className="text-base font-bold leading-[18px] text-main">{title}</span>
                <span className="rounded-full bg-bg px-2 py-0.5 text-xs font-bold leading-4 text-second">
                    {searching ? `${items.length}/${total}` : total}
                </span>
                <ChevronDownIcon
                    width={18}
                    height={18}
                    className={cn('ml-auto shrink-0 text-second transition-transform', { '-rotate-90': collapsed })}
                />
            </ClickableButton>
            {collapsed ? null : (
                <>
                    <ul
                        id={id}
                        className="flex w-full flex-col divide-y divide-line overflow-hidden rounded-xl border border-line bg-bottom dark:bg-bg"
                    >
                        <AnimatePresence mode="wait">{visibleItems.map(renderItem)}</AnimatePresence>
                    </ul>
                    {!searching && hiddenCount > 0 ? (
                        <ClickableButton
                            className="self-start text-medium font-normal leading-[18px] text-highlight hover:underline"
                            aria-controls={id}
                            onClick={() => setExpanded((x) => !x)}
                        >
                            {expanded ? <Trans>Show less</Trans> : <Trans>Show {hiddenCount} more</Trans>}
                        </ClickableButton>
                    ) : null}
                </>
            )}
        </section>
    );
}

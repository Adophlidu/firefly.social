'use client';

import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';
import { memo, useState } from 'react';

const ITEM_CLASS_NAME =
    'inline-flex h-11 items-center justify-center whitespace-nowrap border-b-2 px-1 text-center text-base font-semibold leading-[44px] transition-all hover:cursor-pointer hover:text-main focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 data-[state=active]:border-current data-[state=active]:text-main data-[state=inactive]:border-transparent data-[state=inactive]:text-third';

const ITEMS = [
    { value: 'tokens', label: 'Tokens' },
    { value: 'transactions', label: 'Transactions' },
    { value: 'activity', label: 'Activity', disabled: true },
];

export const TabBarDemo = memo(function TabBarDemo({
    withTrailing,
    initialValue = 'tokens',
}: {
    withTrailing?: boolean;
    /** Pass a value no item owns to see the tablist take the tab stop instead. */
    initialValue?: string;
}) {
    const [value, setValue] = useState(initialValue);
    return (
        <TabBar value={value} onValueChange={setValue} className="w-full">
            <TabBarList
                aria-label="Wallet sections"
                className="flex h-11 w-full items-center justify-start gap-4 border-b border-b-secondaryLine"
            >
                {ITEMS.map((item) => (
                    <TabBarItem
                        key={item.value}
                        value={item.value}
                        disabled={item.disabled}
                        className={ITEM_CLASS_NAME}
                    >
                        {item.label}
                    </TabBarItem>
                ))}
                {withTrailing ? (
                    <a href="#tab-bar" className="ml-auto shrink-0 text-sm text-second">
                        History
                    </a>
                ) : null}
            </TabBarList>
        </TabBar>
    );
});

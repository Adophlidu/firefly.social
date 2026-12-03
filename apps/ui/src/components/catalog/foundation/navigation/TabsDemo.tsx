'use client';

import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { memo, useState } from 'react';

interface DemoTabItem {
    value: string;
    label: string;
    suffix?: string;
}

const ITEMS: DemoTabItem[] = [
    { value: 'posts', label: 'Posts' },
    { value: 'replies', label: 'Replies' },
    { value: 'media', label: 'Media' },
];

const FILLED_WITH_SUFFIX: DemoTabItem[] = [
    { value: 'top-10', label: 'Top 10', suffix: '61.57%' },
    { value: 'top-11-30', label: 'Top 11-30', suffix: '23.37%' },
    { value: 'top-31-50', label: 'Top 31-50', suffix: '8.12%' },
];

export const TabsDemo = memo(function TabsDemo({
    variant,
    withSuffix = false,
}: {
    variant: 'solid' | 'subtle' | 'filled';
    withSuffix?: boolean;
}) {
    const items = withSuffix ? FILLED_WITH_SUFFIX : ITEMS;
    const [value, setValue] = useState(items[0].value);
    return (
        <Tabs value={value} onChange={setValue} variant={variant}>
            {items.map((item) => (
                <Tab key={item.value} value={item.value}>
                    {item.label}
                    {item.suffix ? <span className="opacity-70">{item.suffix}</span> : null}
                </Tab>
            ))}
        </Tabs>
    );
});

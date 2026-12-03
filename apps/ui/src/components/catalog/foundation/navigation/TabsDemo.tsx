'use client';

import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { memo, useState } from 'react';

const ITEMS = [
    { value: 'posts', label: 'Posts' },
    { value: 'replies', label: 'Replies' },
    { value: 'media', label: 'Media' },
];

export const TabsDemo = memo(function TabsDemo({ variant }: { variant: 'solid' | 'subtle' | 'filled' }) {
    const [value, setValue] = useState('posts');
    return (
        <Tabs value={value} onChange={setValue} variant={variant}>
            {ITEMS.map((item) => (
                <Tab key={item.value} value={item.value}>
                    {item.label}
                </Tab>
            ))}
        </Tabs>
    );
});

'use client';

import { VirtualGridList } from '@dimensiondev/ui/VirtualGridList';
import { memo } from 'react';

const ITEMS = Array.from({ length: 24 }, (_, i) => `Item ${i + 1}`);

function renderItem(_index: number, item: string) {
    return (
        <div className="flex h-12 items-center justify-center rounded-lg bg-lightBg text-sm text-main">{item}</div>
    );
}

export const VirtualGridListDemo = memo(function VirtualGridListDemo() {
    // w-full: VirtuosoGrid's absolutely positioned scroller collapses to 0 width as a flex item.
    return (
        <div className="w-full min-w-0">
            <VirtualGridList
                style={{ height: 260 }}
                data={ITEMS}
                listClassName="grid grid-cols-4 gap-2 p-2"
                itemContent={renderItem}
            />
        </div>
    );
});

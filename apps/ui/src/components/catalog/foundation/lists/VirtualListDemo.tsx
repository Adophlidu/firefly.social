'use client';

import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { memo } from 'react';

const ITEMS = Array.from({ length: 40 }, (_, i) => `Item ${i + 1}`);

function renderItem(_index: number, item: string) {
    return <div className="border-b border-secondaryLine px-4 py-2 text-sm text-main last:border-b-0">{item}</div>;
}

export const VirtualListDemo = memo(function VirtualListDemo() {
    // w-full: Virtuoso's absolutely positioned scroller collapses to 0 width as a flex item.
    return (
        <div className="w-full min-w-0">
            <VirtualList style={{ height: 260 }} data={ITEMS} itemContent={renderItem} />
        </div>
    );
});

'use client';

import { VirtualList } from '@dimensiondev/ui/VirtualList';
import { VirtualListFooter, type VirtualListFooterProps } from '@dimensiondev/ui/VirtualListFooter';
import { memo } from 'react';

const ITEMS = Array.from({ length: 5 }, (_, i) => `Item ${i + 1}`);

const LOADING_CONTEXT: VirtualListFooterProps['context'] = {
    hasNextPage: true,
    fetchNextPage: () => Promise.resolve(),
    isFetching: true,
    itemsRendered: true,
};

const BOTTOM_TEXT_CONTEXT: VirtualListFooterProps['context'] = {
    hasNextPage: false,
    itemsRendered: true,
    isScrollable: true,
    footerText: "You've hit rock bottom.",
};

function renderItem(_index: number, item: string) {
    return <div className="border-b border-secondaryLine px-4 py-2 text-sm text-main last:border-b-0">{item}</div>;
}

export const VirtualListFooterDemo = memo(function VirtualListFooterDemo({
    showBottomText,
}: {
    showBottomText?: boolean;
}) {
    // w-full: Virtuoso's absolutely positioned scroller collapses to 0 width as a flex item.
    return (
        <div className="w-full min-w-0">
            <VirtualList
                style={{ height: 260 }}
                data={ITEMS}
                itemContent={renderItem}
                components={{ Footer: VirtualListFooter }}
                context={showBottomText ? BOTTOM_TEXT_CONTEXT : LOADING_CONTEXT}
            />
        </div>
    );
});

'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useWindowSize } from '@dimensiondev/hooks/useWindowSize';
import { useId, useMemo } from 'react';
import { Virtuoso, type VirtuosoHandle, type VirtuosoProps } from 'react-virtuoso';

export interface VirtualListProps<ItemData = unknown, Context = unknown> extends VirtuosoProps<ItemData, Context> {
    listKey?: string;
    virtuosoRef?: React.RefObject<VirtuosoHandle | null>;
}

const DESKTOP_OVERSCAN_PX = 300;

export function VirtualList<ItemData = unknown, Context = unknown>({
    listKey: _listKey,
    virtuosoRef,
    ...rest
}: VirtualListProps<ItemData, Context>) {
    const { height } = useWindowSize();
    const isMedium = useIsMedium();
    const listId = useId();

    const context = useMemo(() => ({ ...rest.context, virtualListId: listId }) as Context, [listId, rest.context]);

    return (
        <Virtuoso
            // Disable overscan on mobile to avoid react-virtuoso's urx signal loop
            // that causes "Maximum call stack size exceeded" on iOS.
            // See: https://github.com/petyosi/react-virtuoso/issues/946
            // A small overscan keeps each scroll-triggered flushSync render to a few rows.
            overscan={isMedium ? DESKTOP_OVERSCAN_PX : 0}
            increaseViewportBy={height}
            id={listId}
            {...rest}
            data-use-window-scroll={!!rest.useWindowScroll}
            context={context}
            isScrolling={(isScrolling) => {
                rest.isScrolling?.(isScrolling);
            }}
            ref={virtuosoRef}
        />
    );
}

'use client';

import { useWindowSize } from '@dimensiondev/hooks/useWindowSize';
import { VirtuosoGrid, type VirtuosoGridProps } from 'react-virtuoso';

export interface VirtualGridListProps<ItemData = unknown, Context = unknown> extends VirtuosoGridProps<
    ItemData,
    Context
> {
    /** Not used by this component directly; kept so callers can key scroll-position restoration off it. */
    listKey?: string;
}

export function VirtualGridList<ItemData = unknown, Context = unknown>({
    listKey: _listKey,
    ...rest
}: VirtualGridListProps<ItemData, Context>) {
    const { height } = useWindowSize();
    return <VirtuosoGrid overscan={height} {...rest} />;
}

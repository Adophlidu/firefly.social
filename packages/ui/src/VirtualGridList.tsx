'use client';

import { useWindowSize } from '@dimensiondev/hooks/useWindowSize';
import { VirtuosoGrid, type VirtuosoGridProps } from 'react-virtuoso';

export type VirtualGridListProps<ItemData = unknown, Context = unknown> = VirtuosoGridProps<ItemData, Context>;

export function VirtualGridList<ItemData = unknown, Context = unknown>(rest: VirtualGridListProps<ItemData, Context>) {
    const { height } = useWindowSize();
    return <VirtuosoGrid overscan={height} {...rest} />;
}

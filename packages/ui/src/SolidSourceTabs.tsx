'use client';

import { SolidTabs, type SolidTabsLinkProps } from '@dimensiondev/ui/SolidTabs';
import type { ComponentType, ReactNode } from 'react';

export interface SolidSourceTabsProps<T> {
    active: T;
    sources: Array<{ source: T; link?: string }>;
    onChange?: (source: T) => void;
    itemRender: (source: T) => ReactNode;
    LinkComponent: ComponentType<SolidTabsLinkProps>;
}

export function SolidSourceTabs<T>({ active, sources, onChange, itemRender, LinkComponent }: SolidSourceTabsProps<T>) {
    return (
        <SolidTabs<T>
            data={sources.map(({ source }) => source)}
            link={(source) => sources.find((s) => s.source === source)?.link || ''}
            onChange={onChange}
            isSelected={(source) => source === active}
            itemRender={itemRender}
            LinkComponent={LinkComponent}
        />
    );
}

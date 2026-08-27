'use client';

import type { PropsWithChildren, ReactNode } from 'react';

import { useSelectedLayoutSegments } from '#/esm/navigation.js';

interface Props extends PropsWithChildren {
    otherwise?: ReactNode;
}

export function isWithinDiscover(segments: string[]) {
    return segments.includes('(discover)') || segments.includes('discover') || segments.includes('explore');
}

export function WithinDiscover({ children, otherwise }: Props) {
    const segments = useSelectedLayoutSegments();
    return isWithinDiscover(segments) ? children : otherwise;
}

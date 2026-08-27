'use client';

import { useSelectedLayoutSegments } from 'next/navigation.js';
import type { PropsWithChildren, ReactNode } from 'react';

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

'use client';

import type { PropsWithChildren, ReactNode } from 'react';

import { useContentSegments } from '#/contexts/ContentSegmentsContext.js';

interface Props extends PropsWithChildren {
    otherwise?: ReactNode;
}

export function isWithinDiscover(segments: string[]) {
    return segments.includes('(discover)') || segments.includes('discover') || segments.includes('explore');
}

export function WithinDiscover({ children, otherwise }: Props) {
    const segments = useContentSegments();
    return isWithinDiscover(segments) ? children : otherwise;
}

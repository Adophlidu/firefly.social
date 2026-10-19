'use client';

import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { memo } from 'react';

function SampleContent({ title, caption }: { title: string; caption: string }) {
    return (
        <>
            <span className="block text-sm font-bold text-main">{title}</span>
            <span className="mt-1 block text-xs text-second">{caption}</span>
        </>
    );
}

export const CardSurfaceStaticDemo = memo(function CardSurfaceStaticDemo() {
    return (
        <CardSurface className="max-w-sm p-3">
            <SampleContent title="Static surface" caption="No hover state; used for error and empty states." />
        </CardSurface>
    );
});

export const CardSurfaceLinkDemo = memo(function CardSurfaceLinkDemo() {
    return (
        <CardSurface href="https://firefly.social" className="max-w-sm p-3">
            <SampleContent title="Link surface" caption="Hover to see the border step and shadow lift." />
        </CardSurface>
    );
});

export const CardSurfaceInteractiveDemo = memo(function CardSurfaceInteractiveDemo() {
    return (
        <CardSurface interactive className="max-w-sm p-3">
            <SampleContent
                title="Interactive surface"
                caption="Hover state without a link, for cards with their own buttons."
            />
        </CardSurface>
    );
});

export const CardSurfacePendingDemo = memo(function CardSurfacePendingDemo() {
    return (
        <CardSurface pending className="max-w-sm p-3">
            <span className="block h-4 w-32 rounded bg-bg" />
            <span className="mt-2 block h-3 w-48 rounded bg-bg" />
        </CardSurface>
    );
});

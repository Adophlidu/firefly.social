'use client';

import { FestiveAurora } from '@dimensiondev/ui/festive/FestiveAurora';
import { FestiveSleigh } from '@dimensiondev/ui/festive/FestiveSleigh';
import { FestiveSnowfall, type SnowIntensity, useDocumentSnowTheme } from '@dimensiondev/ui/festive/FestiveSnowfall';
import { Switch } from '@dimensiondev/ui/Switch';
import { memo, type ReactNode, useId, useState } from 'react';

import { FestiveSkinScope } from '#/components/catalog/product/seasonal/FestiveSkinScope.js';

/**
 * Snowfall and aurora are full-viewport layers mounted on <body>, not inside the example card, so
 * the demo starts them only on request and they cover this catalog page until switched off.
 */
const PagePreview = memo(function PagePreview({ label, children }: { label: string; children: ReactNode }) {
    const [on, setOn] = useState(false);
    const labelId = useId();

    return (
        <div className="flex items-center gap-3">
            <Switch checked={on} onChange={setOn} aria-labelledby={labelId} />
            <span id={labelId} className="text-sm text-main">
                {label}
            </span>
            {on ? <FestiveSkinScope>{children}</FestiveSkinScope> : null}
        </div>
    );
});

export const FestiveSnowfallDemo = memo(function FestiveSnowfallDemo({
    intensity = 'full',
}: {
    intensity?: SnowIntensity;
}) {
    const theme = useDocumentSnowTheme();
    return (
        <PagePreview label={`Snow on this page (${intensity})`}>
            <FestiveSnowfall theme={theme} intensity={intensity} motes={intensity === 'full'} />
        </PagePreview>
    );
});

export const FestiveAuroraDemo = memo(function FestiveAuroraDemo() {
    return (
        <PagePreview label="Aurora on this page (dark) / morning wash (light)">
            <FestiveAurora mode="full" />
        </PagePreview>
    );
});

export const FestiveSleighDemo = memo(function FestiveSleighDemo() {
    return (
        <PagePreview label="Sleigh over this page (dark theme; first pass 20 s after switching on)">
            <FestiveSleigh />
        </PagePreview>
    );
});

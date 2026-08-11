'use client';

import { SportCellFooter } from '@dimensiondev/ui/SportCellFooter';

export function SportCellFooterDemo() {
    return (
        <SportCellFooter
            startTime="2026-03-01T18:00:00Z"
            volume={1_250_000}
            leagueName="NBA"
            renderVolumeLabel={(formattedVolume) => `${formattedVolume} Vol.`}
        />
    );
}

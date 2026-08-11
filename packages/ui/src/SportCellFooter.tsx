'use client';

import dayjs from 'dayjs';
import { memo, type ReactNode } from 'react';

export interface SportCellFooterProps {
    startTime?: string;
    volume: string | number;
    leagueName?: string;
    /** Renders the formatted volume (e.g. "$1.2M") into a localized label, e.g. `<Trans>{formattedVolume} Vol.</Trans>`. */
    renderVolumeLabel: (formattedVolume: string) => ReactNode;
}

export const SportCellFooter = memo(function SportCellFooter({
    startTime,
    volume,
    leagueName,
    renderVolumeLabel,
}: SportCellFooterProps) {
    const vol = typeof volume === 'string' ? Number(volume) : volume;
    const formattedVol = `$${(vol / 1_000_000).toFixed(1)}M`;

    const formattedTime = startTime ? dayjs(new Date(startTime).getTime()).format('MMM D, h:mm A') : null;

    return (
        <div className="text-second flex items-center gap-2 text-xs leading-[14px]">
            {formattedTime ? <span>{formattedTime}</span> : null}
            <span>{renderVolumeLabel(formattedVol)}</span>
            {leagueName ? <span>{leagueName}</span> : null}
        </div>
    );
});

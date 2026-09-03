'use client';

import { CalendarPosterImage } from '@dimensiondev/ui/calendar/CalendarPosterImage';
import { memo } from 'react';

import { Swatch } from '#/components/catalog/shared/Swatch.js';

const FALLBACK = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60"><rect width="60" height="60" fill="none" stroke="#9ca3af" stroke-width="4"/></svg>',
)}`;

const POSTER = `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="450" height="156"><rect width="450" height="156" fill="#7c5cff"/></svg>',
)}`;

export const CalendarPosterImageDemo = memo(function CalendarPosterImageDemo() {
    return (
        <div className="flex w-full max-w-sm flex-col gap-4">
            <Swatch label="loaded">
                <CalendarPosterImage src={POSTER} fallbackSrc={FALLBACK} />
            </Swatch>
            <Swatch label="broken src → fallback">
                <CalendarPosterImage src="https://example.invalid/missing.png" fallbackSrc={FALLBACK} />
            </Swatch>
        </div>
    );
});

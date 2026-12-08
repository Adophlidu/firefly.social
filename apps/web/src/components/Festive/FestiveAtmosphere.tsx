'use client';

import { FestiveAurora } from '@dimensiondev/ui/festive/FestiveAurora';
import { FestiveSleigh } from '@dimensiondev/ui/festive/FestiveSleigh';
import { FestiveSnowfall, type ReadingSpan, useDocumentSnowTheme } from '@dimensiondev/ui/festive/FestiveSnowfall';
import { memo, useCallback, useEffect } from 'react';

import { usePathname } from '#/esm/navigation.js';
import { resolveFestiveRouteMood } from '#/helpers/resolveFestiveRouteMood.js';

/**
 * The reading column the snow dims behind: the app shell's centered frame (1265px on lg, the full
 * width below it). Routes without the frame (signup, legal pages) have no column to protect.
 */
function readAppShellSpan(): ReadingSpan | null {
    const frame = document.querySelector('[data-app-shell]');
    if (!frame) return null;
    const rect = frame.getBoundingClientRect();
    return rect.width ? { left: rect.left, right: rect.right } : null;
}

/**
 * The Christmas skin's living backdrop in apps/web: aurora or winter-morning sky, three-layer
 * snowfall and warm firefly lights. Lazy-loaded by `FestiveRoot` only while the skin is on; the
 * layers themselves mount on <body> (see @dimensiondev/ui/festive/FestiveSnowfall for the stacking).
 * Trading and chart routes get the calm mood; chat keeps its own atmosphere (`resolveFestiveRouteMood`).
 * The mood is also published as `<html data-festive-mood>`, so the chrome decorations that only
 * belong on full-mood routes (aside snow drifts and holly, the header strand) can key off it in CSS.
 */
export const FestiveAtmosphere = memo(function FestiveAtmosphere() {
    const theme = useDocumentSnowTheme();
    const mood = resolveFestiveRouteMood(usePathname());
    const getReadingSpan = useCallback(readAppShellSpan, []);

    useEffect(() => {
        const root = document.documentElement;
        root.dataset.festiveMood = mood;
        return () => {
            delete root.dataset.festiveMood;
        };
    }, [mood]);

    return (
        <>
            <FestiveAurora mode={mood === 'full' ? 'full' : mood === 'calm' ? 'calm' : 'hidden'} />
            <FestiveSnowfall
                theme={theme}
                intensity={mood === 'full' ? 'full' : 'calm'}
                motes={mood === 'full'}
                getReadingSpan={getReadingSpan}
            />
            {/* Santa's sleigh crossing the aurora now and then: the night sky of full-mood routes only. */}
            {theme === 'dark' && mood === 'full' ? <FestiveSleigh /> : null}
        </>
    );
});

'use client';

import { memo, useEffect, useRef } from 'react';

import { acquireFestiveLayer, releaseFestiveLayer } from '#/festive/snow/layerHost.js';

/** `full` on most routes; `calm` (trading routes) and `hidden` (the page paints its own sky) show nothing. */
export type FestiveAuroraMode = 'full' | 'calm' | 'hidden';

const LAYER_KEY = 'aurora';

/**
 * z 19 in the root stacking context: over the app's `relative z-10` wrapper, right under the front
 * snow (z 20) and under the docks, wallet and modals (z 30+). It used to sit at z 0, behind the
 * page, but the page mixes transparent columns with opaque sticky headers, so the sky showed
 * through one and not the other and every header read as a dark rectangle cut out of the aurora.
 * In front, blended with `screen` (dark) / `multiply` (light) in FestiveAtmosphere.css, it lights
 * every surface evenly, and those blend modes leave white text (dark) and dark text (light) as
 * they are. Trading routes hide it: nothing may tint a chart or a price.
 */
const AURORA_Z_INDEX = 19;

function build(host: HTMLElement) {
    // Light theme: a still cold-to-warm morning wash. Dark theme: three drifting ribbons.
    // Which one shows is decided in FestiveAtmosphere.css from the <html> theme class.
    const sky = document.createElement('div');
    sky.className = 'festive-aurora-sky';
    const ribbons = document.createElement('div');
    ribbons.className = 'festive-aurora-ribbons';

    for (const index of [1, 2, 3]) {
        const ribbon = document.createElement('div');
        ribbon.className = `festive-aurora-ribbon festive-aurora-ribbon-${index}`;
        ribbons.appendChild(ribbon);
    }

    host.append(sky, ribbons);
    return { state: host, dispose: () => {} };
}

/**
 * The sky of the Christmas skin: a slow aurora on the polar night (dark), a faint winter-morning
 * wash on the snow day (light). Pure CSS: pre-softened gradients moved by transform/opacity
 * keyframes, no filters, static under prefers-reduced-motion.
 */
export const FestiveAurora = memo(function FestiveAurora({ mode = 'full' }: { mode?: FestiveAuroraMode }) {
    const hostRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
        const layer = acquireFestiveLayer(LAYER_KEY, {
            className: 'festive-aurora',
            zIndex: AURORA_Z_INDEX,
            reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            create: build,
        });
        hostRef.current = layer.host;
        return () => {
            hostRef.current = null;
            releaseFestiveLayer(LAYER_KEY);
        };
    }, []);

    // Declared after the mount effect, so it also sets the first mode.
    useEffect(() => {
        if (hostRef.current) hostRef.current.dataset.mode = mode;
    }, [mode]);

    return null;
});

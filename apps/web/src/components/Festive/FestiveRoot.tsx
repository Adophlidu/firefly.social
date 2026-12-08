'use client';

import { memo } from 'react';

import { FestiveSkinSync } from '#/components/Festive/FestiveSkinSync.js';
import { dynamic } from '#/esm/dynamic.js';
import { useFestiveSkin } from '#/hooks/useFestiveSkin.js';

const FestiveAtmosphere = dynamic(
    () => import('#/components/Festive/FestiveAtmosphere.js').then((m) => m.FestiveAtmosphere),
    { ssr: false },
);

const FestiveExtras = dynamic(() => import('#/components/Festive/FestiveExtras.js').then((m) => m.FestiveExtras), {
    ssr: false,
});

/**
 * Mount point of the Christmas skin in `LayoutBody`. `FestiveSkinSync` always runs so the
 * `<html data-skin>` attribute follows the visitor's preference and the calendar; the layers
 * load only while the skin is on, so the rest of the year pays for none of them.
 */
export const FestiveRoot = memo(function FestiveRoot() {
    const active = useFestiveSkin();

    return (
        <>
            <FestiveSkinSync />
            {active ? (
                <>
                    <FestiveAtmosphere />
                    <FestiveExtras />
                </>
            ) : null}
        </>
    );
});

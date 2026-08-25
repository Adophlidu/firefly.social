'use client';

import { type ExploreSourceInURL, ExploreType } from '@dimensiondev/enums';
import { memo } from 'react';

import { ExploreSourceTabs } from '#/components/Explores/ExploreSourceTabs.js';
import { NoSSR } from '#/components/NoSSR.js';
import { ExploreSourceNav } from '#/components/SourceNav/ExploreSourceNav.js';
import { PredictionSourceNav } from '#/components/SourceNav/PredictionSourceNav.js';
import { useParams } from '#/esm/navigation.js';

export const ExploreSubnav = memo(function ExploreSubnav() {
    const { explore, source } = useParams<{ explore: ExploreType; source?: string }>();

    return (
        <>
            <ExploreSourceTabs explore={explore} />
            {explore === ExploreType.Prediction ? (
                <PredictionSourceNav className="bg-primaryBottom" />
            ) : source ? (
                <NoSSR>
                    <ExploreSourceNav
                        explore={explore}
                        source={source as ExploreSourceInURL}
                        className="bg-primaryBottom"
                    />
                </NoSSR>
            ) : null}
        </>
    );
});

'use client';

import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { LiveGachaSection } from '#/components/Cards/Home/LiveGachaSection.js';
import { MyCollectionsSection } from '#/components/Cards/Home/MyCollectionsSection.js';
import { CardsPageHeader } from '#/components/Cards/shared/CardsPageHeader.js';

export const CardsHomePage = memo(function CardsHomePage() {
    return (
        <div className="min-h-dvh">
            <CardsPageHeader title={<Trans>Cards</Trans>} />
            <div className="flex min-w-0 flex-col gap-8 px-4 pb-10 pt-2 md:px-6">
                <LiveGachaSection />
                <MyCollectionsSection />
            </div>
        </div>
    );
});

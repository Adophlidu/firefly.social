'use client';

import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';

import { Comeback } from '#/components/Comeback.js';

export default function ProfileNotFound() {
    return (
        <div className="flex grow flex-col">
            <div className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-line bg-primaryBottom px-4">
                <div className="flex items-center gap-7">
                    <Comeback />
                    <span className="text-xl font-black text-lightMain">
                        <Trans>Profile details</Trans>
                    </span>
                </div>
            </div>
            <NoResultsFallback message={<Trans>Profile could not be found.</Trans>} />
        </div>
    );
}

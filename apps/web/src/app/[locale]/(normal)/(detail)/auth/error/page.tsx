'use client';

import { Source } from '@dimensiondev/enums';
import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';
import { Trans } from '@lingui/react/macro';

import { NavigatorBar } from '#/components/NavigatorBar/index.js';
import { NotLoginFallback } from '#/components/NotLoginFallback.js';

export default function Page() {
    return (
        <div className="flex w-full flex-col items-center">
            <div className="sticky top-[var(--mobile-header-offset,54px)] z-20 flex w-full flex-col bg-primaryBottom md:top-0">
                <TimelineTitle title={<Trans>Something went wrong</Trans>} />
            </div>
            <NavigatorBar />
            <NotLoginFallback source={Source.Twitter} className="!pt-[100px]" />
        </div>
    );
}

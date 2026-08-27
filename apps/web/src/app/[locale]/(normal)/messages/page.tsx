import { Loading } from '@dimensiondev/ui/Loading';
import { Suspense } from 'react';

import { DirectMessages } from '#/components/DirectMessages/DirectMessages.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { notFound } from '#/esm/navigation/server.js';

export default function Page() {
    if (!FEATURE_FLAGS.messages) notFound();

    return (
        <Suspense
            fallback={
                <div className="flex h-dvh min-h-0 w-full items-center justify-center overflow-hidden bg-primaryBottom md:border-r md:border-line">
                    <Loading />
                </div>
            }
        >
            <DirectMessages />
        </Suspense>
    );
}

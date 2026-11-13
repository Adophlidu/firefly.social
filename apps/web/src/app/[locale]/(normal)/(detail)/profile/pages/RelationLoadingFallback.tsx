import { Loading } from '@dimensiondev/ui/Loading';

import { DetailHeader } from '#/components/DetailHeader.js';

/**
 * The relation page while its profile loads: the same header with a placeholder where the name goes, so the
 * title never reads "Profile" (the parent `profile/loading.tsx`) before the user's name.
 */
export function RelationLoadingFallback() {
    return (
        <>
            <DetailHeader
                title={
                    // A span, not <Skeleton> (a div): the title renders inside an <h2>.
                    <span
                        aria-hidden
                        className="inline-block h-5 w-32 animate-pulse rounded bg-skeleton align-middle motion-reduce:animate-none"
                    />
                }
            />
            <Loading />
        </>
    );
}

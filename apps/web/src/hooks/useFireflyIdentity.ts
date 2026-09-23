import type { Source } from '@dimensiondev/enums';
import type { FireflyIdentity } from '@dimensiondev/types/firefly';
import { useMemo } from 'react';

export function useFireflyIdentity(source: Source, id: string) {
    return useMemo<FireflyIdentity>(
        () => ({
            source,
            id,
        }),
        [source, id],
    );
}

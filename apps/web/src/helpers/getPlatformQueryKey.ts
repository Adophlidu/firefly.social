import { Source } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

import type { BlockFields } from '#/providers/types/Firefly.js';

export const getPlatformQueryKey = createLookupTableResolver<Source, BlockFields>(
    {
        [Source.Twitter]: 'twitterId',
        [Source.Lens]: 'lensId',
        [Source.Farcaster]: 'fid',
        [Source.Wallet]: 'address',
    } as Record<Source, BlockFields>,
    (source: Source) => {
        throw new UnreachableError('Unsupported source', source);
    },
);

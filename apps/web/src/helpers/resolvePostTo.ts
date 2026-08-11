import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

import { postToBsky } from '#/providers/bsky/postToBsky.js';
import { postToFarcaster } from '#/providers/farcaster/postToFarcaster.js';
import { postToLens } from '#/providers/lens/postToLens.js';
import { postToTwitter } from '#/providers/twitter/postToTwitter.js';

export const resolvePostTo = createLookupTableResolver<SocialSource, typeof postToLens>(
    {
        [Source.Lens]: postToLens,
        [Source.Farcaster]: postToFarcaster,
        [Source.Twitter]: postToTwitter,
        [Source.Bsky]: postToBsky,
    },
    (source: SocialSource) => {
        throw new UnreachableError('source', source);
    },
);

import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

import { BskyPollProvider } from '#/providers/bsky/Poll.js';
import { FarcasterPollProvider } from '#/providers/farcaster/Poll.js';
import { LensPollProvider } from '#/providers/lens/Poll.js';
import { TwitterPollProvider } from '#/providers/twitter/Poll.js';
import type { Provider } from '#/providers/types/Poll.js';

export const resolvePollProvider = createLookupTableResolver<SocialSource, Provider>(
    {
        [Source.Lens]: LensPollProvider,
        [Source.Farcaster]: FarcasterPollProvider,
        [Source.Twitter]: TwitterPollProvider,
        [Source.Bsky]: BskyPollProvider,
    },
    (source: SocialSource) => {
        throw new UnreachableError('source', source);
    },
);

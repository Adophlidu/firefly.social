import type { SocialSource } from '@dimensiondev/enums';
import { FireflyPlatform, Source } from '@dimensiondev/enums';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { UnreachableError } from '@dimensiondev/utils/error';

export const resolveFireflyPlatform = createLookupTableResolver<Source, FireflyPlatform | null>(
    {
        [Source.Farcaster]: FireflyPlatform.Farcaster,
        [Source.Lens]: FireflyPlatform.Lens,
        [Source.Twitter]: FireflyPlatform.Twitter,
        // return null to disable mute detection for Bsky
        [Source.Bsky]: null,
        [Source.Firefly]: FireflyPlatform.Firefly,
        // backend-managed account, not a user connection tracked by mute detection
        [Source.FireflyLens]: null,
        [Source.Article]: FireflyPlatform.Article,
        [Source.Wallet]: FireflyPlatform.Wallet,
        [Source.WalletMix]: FireflyPlatform.Wallet,
        [Source.Tokens]: FireflyPlatform.Token,
        [Source.DAOs]: FireflyPlatform.DAOs,
        [Source.Prediction]: FireflyPlatform.Polymarket,
        [Source.Polymarket]: FireflyPlatform.Polymarket,
        [Source.WorldCup]: null,
        [Source.Telegram]: null,
        [Source.Google]: null,
        [Source.Email]: null,
        [Source.Apple]: null,
        [Source.Posts]: null,
        [Source.Notifications]: null,
        [Source.Swap]: null,
        [Source.Transactions]: null,
        [Source.Activities]: null,
        [Source.Perps]: null,
    },
    (source) => {
        throw new UnreachableError('source', source);
    },
);

export const resolveFireflyPlatformFromSocialSource = createLookupTableResolver<SocialSource, FireflyPlatform>(
    {
        [Source.Farcaster]: FireflyPlatform.Farcaster,
        [Source.Lens]: FireflyPlatform.Lens,
        [Source.Twitter]: FireflyPlatform.Twitter,
        [Source.Bsky]: FireflyPlatform.Bsky,
    },
    (source) => {
        throw new UnreachableError('source', source);
    },
);

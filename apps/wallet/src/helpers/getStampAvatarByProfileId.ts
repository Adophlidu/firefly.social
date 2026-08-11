import { FIREFLY_STAMP_DEV_URL, FIREFLY_STAMP_URL } from '@dimensiondev/constants/static';
import { Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { bom } from '@dimensiondev/utils/bom';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import urlcat from 'urlcat';

const STAMP_URL =
    envs.external.NEXT_PUBLIC_FIREFLY_DEV_API === STATUS.Enabled ? FIREFLY_STAMP_DEV_URL : FIREFLY_STAMP_URL;

export function getStampAvatarByProfileId(source: Source, profileId: string, size = 240) {
    const s = Math.min(size, 500);
    switch (source) {
        case Source.Farcaster:
            return urlcat(STAMP_URL, '/farcaster/:id', { id: profileId, s });
        case Source.Lens:
        case Source.FireflyLens:
            return urlcat(STAMP_URL, '/lens/:id', { id: profileId, s });
        case Source.Twitter:
            return bom.window
                ? urlcat('/api/twitter/user/:id/avatar', { id: profileId, s })
                : urlcat(envs.external.NEXT_PUBLIC_SITE_URL, '/api/twitter/user/:id/avatar', { id: profileId, s });
        case Source.Bsky:
            return bom.window
                ? urlcat('/api/bsky/user/:id/avatar', { id: profileId, s })
                : urlcat(envs.external.NEXT_PUBLIC_SITE_URL, '/api/bsky/user/:id/avatar', { id: profileId, s });
        case Source.Firefly:
            return urlcat(STAMP_URL, '/firefly/:id', { id: profileId, s });
        case Source.Wallet:
        case Source.WalletMix:
        case Source.Tokens:
        case Source.Article:
        case Source.DAOs:
        case Source.Polymarket:
        case Source.Prediction:
            return urlcat(STAMP_URL, '/:address', { address: profileId, s });
        case Source.Telegram:
        case Source.Google:
        case Source.Apple:
        case Source.Posts:
        case Source.Notifications:
        case Source.Email:
        case Source.Swap:
        case Source.Transactions:
        case Source.Activities:
        case Source.WorldCup:
        case Source.Perps:
            return '';
        default:
            safeUnreachable(source);
            return '';
    }
}

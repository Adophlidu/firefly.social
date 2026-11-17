import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

export const FEATURE_FLAGS = {
    // One switch for every DM surface: the /dm-iframe rewrite, the /messages embed, the floating
    // panel, and the entry points that open them.
    messages: envs.external.NEXT_PUBLIC_DM === STATUS.Enabled,
    perpetuals: envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled,
    // Sign in or bind a Farcaster account by entering its recovery phrase.
    farcasterRecoveryPhrase: envs.external.NEXT_PUBLIC_FARCASTER_RECOVERY_PHRASE === STATUS.Enabled,
    // LTP-1 trading-page comments (perps + token Comments tabs). Prediction event
    // comments predate the feature and are not covered by this switch.
    comments: envs.external.NEXT_PUBLIC_TRADING_COMMENTS === STATUS.Enabled,
} as const;

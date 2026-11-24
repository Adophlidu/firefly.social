import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

export const FEATURE_FLAGS = {
    // One switch for every DM surface: the /dm-iframe rewrite, the /messages embed, the floating
    // panel, and the entry points that open them.
    messages: envs.external.NEXT_PUBLIC_DM === STATUS.Enabled,
    perpetuals: envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled,
    // Sign in or bind a Farcaster account by entering its recovery phrase.
    farcasterRecoveryPhrase: envs.external.NEXT_PUBLIC_FARCASTER_RECOVERY_PHRASE === STATUS.Enabled,
    // LTP-1 comments: every surface with a Comments tab — perps, token, and
    // prediction (Polymarket event) pages.
    comments: envs.external.NEXT_PUBLIC_TRADING_COMMENTS === STATUS.Enabled,
    // First-session activation guide: the signup seeding, the right-rail card and its
    // activation_guide_* events.
    activationGuide: envs.external.NEXT_PUBLIC_ACTIVATION_GUIDE === STATUS.Enabled,
} as const;

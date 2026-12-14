import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

export const FEATURE_FLAGS = {
    // One switch for every DM surface: the /dm-iframe rewrite, the /messages embed, the floating
    // panel, and the entry points that open them.
    messages: envs.external.NEXT_PUBLIC_DM === STATUS.Enabled,
    // Reserved Group Chat floating dock slot & mini-panel.
    groupChat: envs.external.NEXT_PUBLIC_GROUP_CHAT === STATUS.Enabled,
    perpetuals: envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled,
    cards: envs.external.NEXT_PUBLIC_CARDS_FEATURES === STATUS.Enabled,
    // Sign in or bind a Farcaster account by entering its recovery phrase.
    farcasterRecoveryPhrase: envs.external.NEXT_PUBLIC_FARCASTER_RECOVERY_PHRASE === STATUS.Enabled,
    // Takes (LTP-1): Home and profile Takes, and the Takes tab of the perps, token
    // and prediction (Polymarket event) pages. The env var keeps its old name.
    takes: envs.external.NEXT_PUBLIC_TRADING_COMMENTS === STATUS.Enabled,
    // First-session activation guide: the signup seeding, the right-rail card and its
    // activation_guide_* events.
    activationGuide: envs.external.NEXT_PUBLIC_ACTIVATION_GUIDE === STATUS.Enabled,
    // Web3 Calendar (events and news) in the Discover right sidebar.
    calendar: envs.external.NEXT_PUBLIC_CALENDAR === STATUS.Enabled,
} as const;

import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';

/** The Cards (Renaiss) account is shown only with `NEXT_PUBLIC_CARDS_FEATURES=enabled`. */
export function isCardsEnabled() {
    return envs.external.NEXT_PUBLIC_CARDS_FEATURES === STATUS.Enabled;
}

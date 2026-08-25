import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

export const FEATURE_FLAGS = {
    messages: envs.external.NEXT_PUBLIC_PERPS_DM === STATUS.Enabled,
    perpetuals: envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled,
} as const;

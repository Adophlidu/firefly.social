import { FIREFLY_ROOT_URL, FIREFLY_ROOT_URL_DEV } from '@dimensiondev/constants/static';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/hotpot';

const IS_DEV_API = envs.external.NEXT_PUBLIC_FIREFLY_DEV_API === STATUS.Enabled;

/** The Firefly API this build talks to; the session tokens rotate against it too. */
export const HOTPOT_API_ROOT = IS_DEV_API ? FIREFLY_ROOT_URL_DEV : FIREFLY_ROOT_URL;

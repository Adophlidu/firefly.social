import {
    EVE_HOST_URL,
    EVE_HOST_URL_STAGING,
    FARCASTER_POLL_MINI_APP_URL,
    FARCASTER_POLL_MINI_APP_URL_DEV,
    FIREFLY_ROOT_URL,
    FIREFLY_ROOT_URL_DEV,
    FRAME_DEV_SERVER_URL,
    FRAME_SERVER_URL,
} from '@dimensiondev/constants/static';
import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';

export const settings = {
    get dev() {
        return envs.external.NEXT_PUBLIC_FIREFLY_DEV_API === STATUS.Enabled;
    },
    get FIREFLY_ROOT_URL() {
        return this.dev ? FIREFLY_ROOT_URL_DEV : FIREFLY_ROOT_URL;
    },
    /** firefly_agent (eve) backend; NEXT_PUBLIC_EVE_HOST points it at a local `eve dev`. */
    get EVE_HOST() {
        return process.env.NEXT_PUBLIC_EVE_HOST ?? (this.dev ? EVE_HOST_URL_STAGING : EVE_HOST_URL);
    },
    get FRAME_SERVER_URL() {
        return this.dev ? FRAME_DEV_SERVER_URL : FRAME_SERVER_URL;
    },
    get POLL_MINI_APP_URL() {
        return this.dev ? FARCASTER_POLL_MINI_APP_URL_DEV : FARCASTER_POLL_MINI_APP_URL;
    },
};

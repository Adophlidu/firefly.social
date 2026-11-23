import { createExceptionBeaconHandler } from '@dimensiondev/campaign/observability/beaconRoute';
import { envs } from '@dimensiondev/envs/lol-worlds-2026';

/** Served at `/lol-worlds-iframe/api/beacon/exceptions` on the standalone domain. */
export const POST = createExceptionBeaconHandler(() => envs.internal.FIREFLY_EXCEPTION_TRACKER_API_KEY);

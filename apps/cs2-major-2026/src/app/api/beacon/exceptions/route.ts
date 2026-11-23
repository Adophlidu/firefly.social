import { createExceptionBeaconHandler } from '@dimensiondev/campaign/observability/beaconRoute';
import { envs } from '@dimensiondev/envs/cs2-major-2026';

/** Served at `/cs2-iframe/api/beacon/exceptions` on the standalone domain. */
export const POST = createExceptionBeaconHandler(() => envs.internal.FIREFLY_EXCEPTION_TRACKER_API_KEY);

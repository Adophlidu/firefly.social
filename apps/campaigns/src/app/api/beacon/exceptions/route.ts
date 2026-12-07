import { createExceptionBeaconHandler } from '@dimensiondev/campaign/observability/beaconRoute';
import { envs } from '@dimensiondev/envs/campaigns';

/** Served at `/campaigns-iframe/api/beacon/exceptions` for every campaign. */
export const POST = createExceptionBeaconHandler(() => envs.internal.FIREFLY_EXCEPTION_TRACKER_API_KEY);

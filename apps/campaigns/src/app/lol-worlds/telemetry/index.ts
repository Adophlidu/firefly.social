import { CampaignTelemetry } from '@dimensiondev/campaign/observability/telemetry';
import { envs } from '@dimensiondev/envs/campaigns';

import type { Events } from '#/app/lol-worlds/telemetry/events.js';

export const TelemetryProvider = new CampaignTelemetry<Events>(
    envs.external.NEXT_PUBLIC_TELEMETRY !== 'disabled',
    process.env.NODE_ENV !== 'production',
);

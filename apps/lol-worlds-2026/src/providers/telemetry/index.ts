import { CampaignTelemetry } from '@dimensiondev/campaign/observability/telemetry';
import { envs } from '@dimensiondev/envs/lol-worlds-2026';

import type { Events } from '#/providers/types/Telemetry.js';

export const TelemetryProvider = new CampaignTelemetry<Events>(
    envs.external.NEXT_PUBLIC_TELEMETRY !== 'disabled',
    process.env.NODE_ENV !== 'production',
);

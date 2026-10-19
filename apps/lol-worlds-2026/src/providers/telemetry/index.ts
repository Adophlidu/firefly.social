import { envs } from '@dimensiondev/envs/lol-worlds-2026';
import { sendGAEvent } from '@next/third-parties/google';

import { getPublicParameters } from '#/providers/telemetry/getPublicParameters.js';
import type { Events } from '#/providers/types/Telemetry.js';

function formatParameter(key: string, value: unknown): [string, unknown] {
    if (typeof value === 'boolean') {
        return [key, value === true ? 'Y' : 'N'];
    }
    return [key, value];
}

type CaptureParameters<T extends keyof Events> = [
    T,
    Omit<Events[T]['parameters'], keyof ReturnType<typeof getPublicParameters>> & {
        firefly_account_id?: string;
    },
];

class Telemetry {
    private latestEventId: string | null = null;

    async captureEvent<T extends keyof Events>(...rest: CaptureParameters<T>): Promise<void> {
        const [name, parameters] = rest;

        if (envs.external.NEXT_PUBLIC_TELEMETRY === 'disabled') {
            return;
        }

        const publicParameters = getPublicParameters(crypto.randomUUID(), this.latestEventId);
        this.latestEventId = publicParameters.public_uuid;

        const formattedParameters = Object.fromEntries(
            Object.entries({
                ...publicParameters,
                ...parameters,
            }).map(([key, value]) => formatParameter(key, value)),
        );

        if (process.env.NODE_ENV !== 'production') {
            console.info('[telemetry]', name, formattedParameters);
        }

        sendGAEvent('event', name, formattedParameters);
    }

    async captureEventInSafe<T extends keyof Events>(...rest: CaptureParameters<T>): Promise<void> {
        try {
            await this.captureEvent(...rest);
        } catch (error) {
            console.error('[telemetry] failed to capture event:', rest[0], error);
        }
    }
}

export const TelemetryProvider = new Telemetry();

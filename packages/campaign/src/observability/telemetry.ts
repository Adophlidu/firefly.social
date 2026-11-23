import { sendGAEvent } from '@next/third-parties/google';

function getPublicParameters(eventId: string, previousEventId: string | null) {
    return {
        public_uuid: eventId,
        public_previous_uuid: previousEventId,
        public_ua: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
        public_href: typeof location !== 'undefined' ? location.href : undefined,
    };
}

function formatParameter(key: string, value: unknown): [string, unknown] {
    if (typeof value === 'boolean') {
        return [key, value === true ? 'Y' : 'N'];
    }
    return [key, value];
}

/** An app's event map: `{ [EventId.X]: { parameters: {...} } }`. */
export type CampaignEvents<E> = { [K in keyof E]: { parameters: object } };

type CaptureParameters<E extends CampaignEvents<E>, T extends keyof E> = [
    T,
    Omit<E[T]['parameters'], keyof ReturnType<typeof getPublicParameters>> & {
        firefly_account_id?: string;
    },
];

/** GA4 events through `@next/third-parties`, with the shared `public_*` parameters attached. */
export class CampaignTelemetry<E extends CampaignEvents<E>> {
    private latestEventId: string | null = null;

    /**
     * @param enabled Send events at all (`NEXT_PUBLIC_TELEMETRY !== "disabled"`).
     * @param log Also print each event to the console (pass `process.env.NODE_ENV !== "production"`).
     */
    constructor(
        private readonly enabled: boolean,
        private readonly log = false,
    ) {}

    async captureEvent<T extends keyof E & string>(...rest: CaptureParameters<E, T>): Promise<void> {
        const [name, parameters] = rest;

        if (!this.enabled) return;

        const publicParameters = getPublicParameters(crypto.randomUUID(), this.latestEventId);
        this.latestEventId = publicParameters.public_uuid;

        const formattedParameters = Object.fromEntries(
            Object.entries({
                ...publicParameters,
                ...parameters,
            }).map(([key, value]) => formatParameter(key, value)),
        );

        if (this.log) {
            console.info('[telemetry]', name, formattedParameters);
        }

        sendGAEvent('event', name, formattedParameters);
    }

    async captureEventInSafe<T extends keyof E & string>(...rest: CaptureParameters<E, T>): Promise<void> {
        try {
            await this.captureEvent(...rest);
        } catch (error) {
            console.error('[telemetry] failed to capture event:', rest[0], error);
        }
    }
}

/**
 * The signed-in user's Firefly account id for event parameters: a best-effort lookup, cached
 * (failures included) until `reset` is called after a login change.
 */
export function createTelemetryAccountId(fetchFireflyAccountId: (signal?: AbortSignal) => Promise<string | undefined>) {
    let accountIdPromise: Promise<string | undefined> | null = null;

    function resolve() {
        accountIdPromise ??= fetchFireflyAccountId(AbortSignal.timeout(1500)).catch(() => undefined);
        return accountIdPromise;
    }

    return {
        /** Drops the cached id and, when signed in, fetches the new one right away. */
        reset(signedIn: boolean) {
            accountIdPromise = null;
            if (signedIn) void resolve();
        },
        /** `{ firefly_account_id }` when known (`known` skips the lookup), `{}` otherwise. */
        async withAccountId(known?: string): Promise<{ firefly_account_id?: string }> {
            if (known) return { firefly_account_id: known };
            const resolved = await resolve();
            return resolved ? { firefly_account_id: resolved } : {};
        },
    };
}

export type TelemetryEventPlatform = 'web' | 'wallet' | 'lol-worlds-2026' | 'cs2-major-2026' | 'campaigns';

/** Web event classification, from the `Events` map in apps/web Telemetry.ts. */
export type TelemetryWebEventType = 'access' | 'exit' | 'interact';

export interface TelemetryEventDefinition {
    /**
     * GA4 event name. Should be lowercase snake_case (`object_action_result`);
     * legacy names exist (`Firefly_*` click events, `TPSL` acronyms) and are
     * kept for historical comparability.
     */
    name: string;
    /** Apps whose telemetry enum registers the event. */
    platforms: readonly TelemetryEventPlatform[];
    /** Web classification; wallet / campaign events do not carry one. */
    type?: TelemetryWebEventType;
    /** Section comment of the defining enum, kept so the file stays browsable. */
    section?: string;
}

export interface TelemetryDictionaryIssue {
    event: string;
    problem: string;
}

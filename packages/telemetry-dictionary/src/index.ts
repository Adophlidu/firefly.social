import { telemetryEventDictionary } from '#/dictionary.js';
import type { TelemetryDictionaryIssue, TelemetryEventPlatform } from '#/types.js';

export { telemetryEventDictionary } from '#/dictionary.js';
export type {
    TelemetryDictionaryIssue,
    TelemetryEventDefinition,
    TelemetryEventPlatform,
    TelemetryWebEventType,
} from '#/types.js';

/** GA4 silently truncates event names past 40 characters (BigQuery then stores the truncated form). */
export const TELEMETRY_EVENT_NAME_MAX_LENGTH = 40;

/**
 * Names that already exceed the GA4 length limit. They are stored truncated in
 * BigQuery today; renaming them breaks funnel history, so they stay until a
 * BigQuery mapping view makes a rename comparable (#11689, 原生 issue #11613).
 * Anything new over the limit fails CI — do not extend this list.
 */
export const GRANDFATHERED_OVERLONG_EVENT_NAMES: readonly string[] = [
    'Firefly_wallet_send_recipient_change_wallet_click',
    'Firefly_wallet_send_recipient_wallet_change',
    'polymarket_event_top_holder_change_market_click',
];

export function telemetryEventNames(platform: TelemetryEventPlatform): readonly string[] {
    return telemetryEventDictionary.filter((event) => event.platforms.includes(platform)).map((event) => event.name);
}

/**
 * Dictionary-wide invariants. Hard rules only — naming style (lowercase
 * snake_case, `object_action_result`) is guidance in the README, not law,
 * because the corpus carries legacy names (`Firefly_*` clicks, `TPSL`).
 */
export function validateTelemetryDictionary(): TelemetryDictionaryIssue[] {
    const issues: TelemetryDictionaryIssue[] = [];
    const seen = new Set<string>();

    for (const event of telemetryEventDictionary) {
        if (seen.has(event.name)) {
            issues.push({ event: event.name, problem: 'duplicate name' });
        } else {
            seen.add(event.name);
        }

        if (
            event.name.length > TELEMETRY_EVENT_NAME_MAX_LENGTH &&
            !GRANDFATHERED_OVERLONG_EVENT_NAMES.includes(event.name)
        ) {
            issues.push({
                event: event.name,
                problem: `name is ${event.name.length} characters; GA4 truncates past ${TELEMETRY_EVENT_NAME_MAX_LENGTH}`,
            });
        }
        if (!/^[A-Za-z0-9_]+$/.test(event.name)) {
            issues.push({ event: event.name, problem: 'name contains characters GA4 reserves or rejects' });
        }
        if (event.platforms.length === 0) {
            issues.push({ event: event.name, problem: 'registered on no platform' });
        }
    }

    return issues;
}

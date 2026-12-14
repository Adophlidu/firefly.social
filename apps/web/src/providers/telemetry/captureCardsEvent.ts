import { TelemetryProvider } from '#/providers/telemetry/index.js';
import type { EventId, Events } from '#/providers/types/Telemetry.js';

type CardsEventId =
    | EventId.CARDS_CLICK
    | EventId.CARDS_PACK_CLICK
    | EventId.CARDS_RIP_CLICK
    | EventId.CARDS_RIP_SUCCESS
    | EventId.CARDS_RIP_FAILED
    | EventId.CARDS_BUYBACK_ACCEPT
    | EventId.CARDS_DEPOSIT_CLICK;

/** Parameters carry only slug / quantity / tier / token_id / error code, never typed data or signatures. */
export function captureCardsEvent<E extends CardsEventId>(eventId: E, parameters: Events[E]['parameters']) {
    return TelemetryProvider.captureEventInSafe(eventId, parameters);
}

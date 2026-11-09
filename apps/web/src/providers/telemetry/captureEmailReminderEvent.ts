import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** The "add an email" reminder was shown in the content column (#11616). */
export function captureEmailReminderExposeEvent() {
    return TelemetryProvider.captureEventInSafe(EventId.EMAIL_REMINDER_EXPOSE, {});
}

/** The reminder's CTA was clicked; it opens the login modal on the email view. */
export function captureEmailReminderClickEvent() {
    return TelemetryProvider.captureEventInSafe(EventId.EMAIL_REMINDER_CLICK, {});
}

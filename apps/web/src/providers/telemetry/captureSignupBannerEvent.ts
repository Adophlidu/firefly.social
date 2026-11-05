import type { SignedOutPromoPage } from '#/helpers/resolveSignedOutPromo.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** The banner has a single CTA today; kept as a field so a future variant can report its own. */
export type SignupBannerCta = 'signup';

export function captureSignupBannerExposeEvent(cta: SignupBannerCta, page: SignedOutPromoPage, source?: string) {
    return TelemetryProvider.captureEventInSafe(EventId.SIGNUP_BANNER_EXPOSE, { cta, page, source });
}

export function captureSignupBannerClickEvent(cta: SignupBannerCta, page: SignedOutPromoPage, source?: string) {
    return TelemetryProvider.captureEventInSafe(EventId.SIGNUP_BANNER_CLICK, { cta, page, source });
}

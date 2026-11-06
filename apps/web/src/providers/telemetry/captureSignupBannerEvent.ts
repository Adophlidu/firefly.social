import type { SignedOutPromoPage } from '#/helpers/resolveSignedOutPromo.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** Which CTA of the banner the event is about: signing up, or downloading the app. */
export type SignupBannerCta = 'signup' | 'download';

/** The exposure keeps the `signup` cta it launched with; only clicks report the download CTA. */
export function captureSignupBannerExposeEvent(cta: 'signup', page: SignedOutPromoPage, source?: string) {
    return TelemetryProvider.captureEventInSafe(EventId.SIGNUP_BANNER_EXPOSE, { cta, page, source });
}

export function captureSignupBannerClickEvent(cta: SignupBannerCta, page: SignedOutPromoPage, source?: string) {
    return TelemetryProvider.captureEventInSafe(EventId.SIGNUP_BANNER_CLICK, { cta, page, source });
}

import type { ProfilePageSource } from '@dimensiondev/enums';

import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';

/** The banner has a single CTA today; kept as a field so a future variant can report its own. */
export type ProfileSignupBannerCta = 'signup';

export function captureProfileSignupBannerExposeEvent(cta: ProfileSignupBannerCta, source: ProfilePageSource) {
    return TelemetryProvider.captureEventInSafe(EventId.PROFILE_SIGNUP_BANNER_EXPOSE, {
        cta,
        profile_source: source,
    });
}

export function captureProfileSignupBannerClickEvent(cta: ProfileSignupBannerCta, source: ProfilePageSource) {
    return TelemetryProvider.captureEventInSafe(EventId.PROFILE_SIGNUP_BANNER_CLICK, {
        cta,
        profile_source: source,
    });
}

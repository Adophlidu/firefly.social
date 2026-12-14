import type { SocialSource, Source } from '@dimensiondev/enums';

import { TelemetryProvider } from '@/providers/telemetry/index.js';
import { EventId } from '@/providers/types/Telemetry.js';

export function captureBetProfileFollowEvent(
    followType: SocialSource | Source.Wallet | 'login' | 'proxy_wallet',
) {
    return TelemetryProvider.captureEventInSafe(EventId.POLYMARKET_PROFILE_FOLLOW_CLICK, {
        follow_type: followType,
    });
}
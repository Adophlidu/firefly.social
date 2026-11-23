'use client';

import { useEffect } from 'react';

import { logger } from '#/libs/Logger.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { WALLET_TELEMETRY_EVENTS, type WalletTelemetryEvent } from '#/providers/telemetry/walletTelemetryEvents.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface WalletTelemetryEventData {
    event: WalletTelemetryEvent;
    [key: string]: unknown;
}

export function useWalletTelemetrySubscriber() {
    const subscribeToWalletEvents = useGlobalState((state) => state.subscribeToWalletEvents);

    useEffect(() => {
        const unsubscribe = subscribeToWalletEvents('wallet-telemetry', (data) => {
            const { event, ...params } = data as WalletTelemetryEventData;
            // The iframe is not trusted to name GA4 events; anything outside the
            // whitelist (e.g. an event added on the wallet side but not yet
            // registered here) is dropped rather than forwarded.
            if (!WALLET_TELEMETRY_EVENTS.includes(event)) {
                logger.warn('[telemetry] dropping unknown wallet event:', event);
                return;
            }
            TelemetryProvider.captureEventInSafe(event, params);
        });
        return unsubscribe;
    }, [subscribeToWalletEvents]);
}

'use client';

import { parsePerpsCardPayload, PerpsCard } from '@dimensiondev/ui/PerpsCard';
import type { ReactNode } from 'react';

import { isEmbedded, requestHostOpenPerpsOrder } from '#/lib/iframeBridge.js';

/**
 * The perps card with Long / Short buttons. Only inside the Firefly host, which owns the wallet
 * the order form lives in; a standalone chat and a card attached to a message keep the plain card.
 */
export function renderPerpsClientCard(
    name: string,
    payload: Record<string, unknown>,
    options?: { compact?: boolean },
): ReactNode | undefined {
    if (name !== '@firefly/perps-card' || options?.compact || !isEmbedded()) return undefined;
    const target = parsePerpsCardPayload(payload);
    if (!target) return null;
    return <PerpsCard target={target} onTrade={requestHostOpenPerpsOrder} />;
}

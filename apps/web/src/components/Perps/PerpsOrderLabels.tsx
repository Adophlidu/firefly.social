'use client';

import { Trans } from '@lingui/react/macro';

import type { OpenOrderDirection } from '#/components/Perps/openOrderPresentation.js';

export function OrderDirectionLabel({ direction }: { direction: OpenOrderDirection }) {
    switch (direction) {
        case 'long':
            return <Trans>Long</Trans>;
        case 'short':
            return <Trans>Short</Trans>;
        case 'close-long':
            return <Trans>Close Long</Trans>;
        case 'close-short':
            return <Trans>Close Short</Trans>;
    }
}

export function OrderTypeLabel({ orderType }: { orderType: string }) {
    switch (orderType) {
        case 'Market':
            return <Trans>Market</Trans>;
        case 'Limit':
            return <Trans>Limit</Trans>;
        case 'Stop Market':
            return <Trans>Stop Market</Trans>;
        case 'Stop Limit':
            return <Trans>Stop Limit</Trans>;
        case 'Take Profit Market':
            return <Trans>Take Profit Market</Trans>;
        case 'Take Profit Limit':
            return <Trans>Take Profit Limit</Trans>;
        default:
            return orderType;
    }
}

export function FillDirectionLabel({ direction }: { direction: string }) {
    switch (direction) {
        case 'Open Long':
            return <Trans>Open Long</Trans>;
        case 'Close Long':
            return <Trans>Close Long</Trans>;
        case 'Open Short':
            return <Trans>Open Short</Trans>;
        case 'Close Short':
            return <Trans>Close Short</Trans>;
        default:
            return direction;
    }
}

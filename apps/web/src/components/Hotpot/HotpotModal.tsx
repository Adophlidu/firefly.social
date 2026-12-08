'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { memo } from 'react';
import urlcat from 'urlcat';

import { RoutedActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';

export const HotpotModal = memo(function HotpotModal() {
    return (
        <RoutedActivityIframeModal
            dark
            src={urlcat(SITE_URL, '/campaigns-iframe/hotpot')}
            title="Web3 Hotpot Giveaway"
        />
    );
});

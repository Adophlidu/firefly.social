'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { memo } from 'react';
import urlcat from 'urlcat';

import { RoutedActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';

export const Cs2MajorModal = memo(function Cs2MajorModal() {
    return (
        <RoutedActivityIframeModal
            dark
            src={urlcat(SITE_URL, '/campaigns-iframe/cs2')}
            title="Firefly Esports Cup: CS2 Singapore Major"
        />
    );
});

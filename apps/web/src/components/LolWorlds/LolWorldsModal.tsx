'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { memo } from 'react';
import urlcat from 'urlcat';

import { RoutedActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';

export const LolWorldsModal = memo(function LolWorldsModal() {
    return (
        <RoutedActivityIframeModal
            dark
            src={urlcat(SITE_URL, '/lol-worlds-iframe')}
            title="LoL Worlds 2026 Prediction"
        />
    );
});

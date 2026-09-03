'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { memo } from 'react';
import urlcat from 'urlcat';

import { RoutedActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';

export const WorldCupModal = memo(function WorldCupModal() {
    return <RoutedActivityIframeModal dark src={urlcat(SITE_URL, '/world-cup-iframe')} title="World Cup" />;
});

'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { memo } from 'react';
import urlcat from 'urlcat';

import { RoutedActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';

export const DotaModal = memo(function DotaModal() {
    return <RoutedActivityIframeModal dark src={urlcat(SITE_URL, '/dota-iframe')} title="Dota 2 The International" />;
});

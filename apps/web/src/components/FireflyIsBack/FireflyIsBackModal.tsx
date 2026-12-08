'use client';

import { SITE_URL } from '@dimensiondev/envs/web';
import { memo } from 'react';
import urlcat from 'urlcat';

import { RoutedActivityIframeModal } from '#/components/Activity/ActivityIframeModal.js';

export const FireflyIsBackModal = memo(function FireflyIsBackModal() {
    return (
        <RoutedActivityIframeModal
            src={urlcat(SITE_URL, '/campaigns-iframe/firefly-is-back')}
            title="Firefly Services Fully Restored"
        />
    );
});

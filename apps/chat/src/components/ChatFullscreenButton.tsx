'use client';

import { FullscreenExitIcon } from '@dimensiondev/icons/FullscreenExitIcon';
import { FullscreenIcon } from '@dimensiondev/icons/FullscreenIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { requestHostFullscreen } from '#/lib/iframeBridge.js';

/** Lifts the chat over the host's app shell, as incognito does; not the browser's fullscreen. */
export const ChatFullscreenButton = memo(function ChatFullscreenButton({ isFullscreen }: { isFullscreen: boolean }) {
    const { t } = useLingui();

    return (
        <IconButton
            icon={isFullscreen ? FullscreenExitIcon : FullscreenIcon}
            label={isFullscreen ? t`Exit full screen` : t`Full screen`}
            className="text-main"
            onClick={() => requestHostFullscreen(!isFullscreen)}
        />
    );
});

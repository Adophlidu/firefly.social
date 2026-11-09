'use client';

import { MaximizeIcon } from '@dimensiondev/icons/MaximizeIcon';
import { MinimizeIcon } from '@dimensiondev/icons/MinimizeIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { cn } from '@dimensiondev/utils/cn';
import { useLingui } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

export const ChatFullscreenButton = memo(function ChatFullscreenButton({ className }: { className?: string }) {
    const { t } = useLingui();
    const [isFullscreen, setIsFullscreen] = useState(false);

    useEffect(() => {
        const sync = () => setIsFullscreen(document.fullscreenElement !== null);
        sync();
        document.addEventListener('fullscreenchange', sync);
        return () => document.removeEventListener('fullscreenchange', sync);
    }, []);

    return (
        <IconButton
            icon={isFullscreen ? MinimizeIcon : MaximizeIcon}
            label={isFullscreen ? t`Exit full screen` : t`Full screen`}
            className={cn('text-main', className)}
            onClick={() => {
                if (document.fullscreenElement) {
                    void document.exitFullscreen().catch(() => undefined);
                    return;
                }
                const root = document.documentElement;
                // Missing on iPhone, and rejected when the host iframe has no allow="fullscreen".
                if (typeof root.requestFullscreen !== 'function') return;
                void root.requestFullscreen().catch(() => undefined);
            }}
        />
    );
});

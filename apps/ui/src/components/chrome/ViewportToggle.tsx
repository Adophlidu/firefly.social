'use client';

import { DesktopIcon } from '@dimensiondev/icons/DesktopIcon';
import { MobileIcon } from '@dimensiondev/icons/MobileIcon';
import { memo, useEffect, useState } from 'react';

import { readPreviewMobile, setPreviewMobile } from '#/helpers/previewViewport.js';

export const ViewportToggle = memo(function ViewportToggle() {
    const [mobile, setMobile] = useState(false);

    useEffect(() => {
        setMobile(readPreviewMobile());
    }, []);

    return (
        <button
            type="button"
            aria-pressed={mobile}
            aria-label={mobile ? 'Switch previews to desktop width' : 'Switch previews to mobile width'}
            className="rounded-lg border border-secondaryLine p-1.5 text-second transition-colors hover:border-fireflyBrand hover:text-main"
            onClick={() => {
                const next = !mobile;
                setPreviewMobile(next);
                setMobile(next);
            }}
        >
            {mobile ? <DesktopIcon className="size-5" aria-hidden /> : <MobileIcon className="size-5" aria-hidden />}
        </button>
    );
});

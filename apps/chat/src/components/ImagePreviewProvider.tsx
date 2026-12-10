'use client';

import { PreviewImageGalleryContext } from '@dimensiondev/ui/ImageGalleryCard';
import type { ReactNode } from 'react';

import { requestHostOpenImagePreview } from '#/lib/iframeBridge.js';

/** Gallery images open in the host's post media viewer; standalone, they follow their link. */
export function ImagePreviewProvider({ children }: { children: ReactNode }) {
    return (
        <PreviewImageGalleryContext.Provider value={requestHostOpenImagePreview}>
            {children}
        </PreviewImageGalleryContext.Provider>
    );
}

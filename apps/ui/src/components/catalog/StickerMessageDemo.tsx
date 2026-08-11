'use client';

import { StickerMessage } from '@dimensiondev/ui/StickerMessage';

export function StickerMessageDemo() {
    return (
        <>
            <StickerMessage url="/ui/logo.svg" onPreview={() => {}} />
            <StickerMessage url="/ui/nonexistent-demo-sticker.webp" onPreview={() => {}} />
        </>
    );
}

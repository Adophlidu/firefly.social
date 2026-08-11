'use client';

import { StickerMessage } from '@dimensiondev/ui/StickerMessage';

const labelProps = {
    unsupportedMessageLabel: 'Unsupported message',
    previewLabel: 'Preview sticker',
    stickerAltLabel: 'Sticker',
};

export function StickerMessageDemo() {
    return (
        <>
            <StickerMessage url="/ui/logo.svg" onPreview={() => {}} {...labelProps} />
            <StickerMessage url="/ui/nonexistent-demo-sticker.webp" onPreview={() => {}} {...labelProps} />
        </>
    );
}

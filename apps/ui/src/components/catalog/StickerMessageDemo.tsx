'use client';

import { StickerMessage } from '@dimensiondev/ui/StickerMessage';

export function StickerMessageDemo() {
    return (
        <StickerMessage
            url="https://media.tenor.com/nonexistent-demo-sticker.webp"
            onPreview={() => {}}
            unsupportedMessageLabel="Unsupported message"
            previewLabel="Preview sticker"
            stickerAltLabel="Sticker"
        />
    );
}

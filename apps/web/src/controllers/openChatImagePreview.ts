import { AttachmentType, Source } from '@dimensiondev/enums';
import { parseImageGalleryPayload } from '@dimensiondev/ui/ImageGalleryCard';

import { openPreviewMediaModal } from '#/controllers/openPreviewMediaModal.js';
import type { Attachment } from '#/providers/types/SocialMedia.js';

/** `open-image-preview` from the chat iframe: show an image gallery in the post media viewer. */
export function openChatImagePreview(images: unknown, index: unknown) {
    // Re-validate as the card does: https URLs only, capped count and text.
    const gallery = parseImageGalleryPayload({ images });
    if (!gallery) return false;

    const medias: Attachment[] = gallery.images.map((image) => ({
        type: AttachmentType.Image,
        uri: image.url,
        alt: image.alt,
    }));
    const start =
        typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < medias.length ? index : 0;

    // No post: the source only picks a video player, and these are images.
    openPreviewMediaModal({ index: start, source: Source.Firefly, medias });
    return true;
}

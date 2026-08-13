import { FileMimeType, SourceInURL } from '@dimensiondev/enums';
import { generateVideoCover } from '@dimensiondev/utils/generateVideoCover';

import { uploadToS3 } from '#/services/uploadToS3.js';
import type { MediaObject } from '#/types/compose.js';

export async function uploadVideoCover(media: MediaObject) {
    const covers = await generateVideoCover(media.file, 4);
    if (!covers.length) return;
    return uploadToS3(new File([covers[1] ?? covers[0]], '', { type: FileMimeType.PNG }), SourceInURL.Lens);
}

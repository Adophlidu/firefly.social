import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';

import { useUpdateImages } from '#/components/Compose/useUpdateImages.js';
import { useUpdateVideos } from '#/components/Compose/useUpdateVideos.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { isImageFileType, isMediaFileType, isVideoFileType } from '#/helpers/isMediaFileType.js';
import { isValidPostImage } from '#/helpers/validatePostFile.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

/** Adds files dropped on the composer to the current post. */
export function useDropComposeFiles() {
    const type = useComposeStateStore.use.type();
    const { availableSources } = useCompositePost();

    const updateImages = useUpdateImages();
    const updateVideos = useUpdateVideos();
    return useAsyncFn(
        async (files: File[]) => {
            const validFiles = files.filter((file) => isMediaFileType(file.type));
            if (!validFiles.length) return;
            const validImages = validFiles.filter((file) => {
                if (!isImageFileType(file.type)) return false;
                const message = isValidPostImage(availableSources, file);
                if (message) {
                    enqueueErrorMessage(message, { noReport: true });
                    return false;
                }
                return true;
            });
            updateImages(validImages, availableSources, type);

            const videos = validFiles.filter((file) => isVideoFileType(file.type));
            if (videos.length) {
                await updateVideos(videos, availableSources);
            }
        },
        [availableSources, type, updateImages, updateVideos],
    );
}

'use client';

import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useKeyboardHeight } from '@dimensiondev/hooks/useKeyboardHeight';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { InfoCircleIcon } from '@dimensiondev/icons/InfoCircleIcon';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { cn } from '@dimensiondev/utils/cn';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ComposeActions } from '#/components/Compose/ComposeActions/index.js';
import { ComposeContent } from '#/components/Compose/ComposeContent.js';
import { ComposeThreadContent } from '#/components/Compose/ComposeThreadContent.js';
import { SchedulePostEntryButton } from '#/components/Compose/SchedulePostEntryButton.js';
import { UploadDropArea } from '#/components/Compose/UploadDropArea.js';
import { useUpdateImages } from '#/components/Compose/useUpdateImages.js';
import { useUpdateVideos } from '#/components/Compose/useUpdateVideos.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { isImageFileType, isMediaFileType, isVideoFileType } from '#/helpers/isMediaFileType.js';
import { isValidPostImage } from '#/helpers/validatePostFile.js';
import { useCompositePost } from '#/hooks/useCompositePost.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { useComposeScheduleStateStore } from '#/store/useComposeScheduleStore.js';
import { useComposeStateStore } from '#/store/useComposeStore.js';

export function Title() {
    const { type, posts } = useComposeStateStore();

    switch (type) {
        case 'compose':
            // Only the Takes tabs compose through the Firefly Lens account.
            return posts[0]?.useFireflyLensAccount ? <Trans>New Take</Trans> : <Trans>Compose</Trans>;
        case 'quote':
            return (
                <Trans id="action-quote" comment="Compose dialog title: a social quote-post (not a price quote)">
                    Quote
                </Trans>
            );
        case 'reply':
            return <Trans>Reply</Trans>;
        default:
            safeUnreachable(type);
            return <Trans>Compose</Trans>;
    }
}

export const ComposeUI = memo(function ComposeUI() {
    const isMedium = useIsMedium();
    const isDark = useIsDarkMode();
    const { type, posts, isFailedSchedulePost, showMediaAlert, setShowMediaAlert, updateIsFailedSchedulePost } =
        useComposeStateStore();
    const { scheduleTime, disableSchedule } = useComposeScheduleStateStore();

    const compositePost = useCompositePost();

    const availableSources = compositePost.availableSources;

    const { available, keyboardHeight } = useKeyboardHeight();

    const updateImages = useUpdateImages();
    const updateVideos = useUpdateVideos();
    const [{ loading }, handleDropFiles] = useAsyncFn(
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

    return (
        <>
            <div
                className={cn(
                    'no-scrollbar flex min-h-[318px] flex-col overflow-auto px-4 pb-4',
                    isMedium ? 'h-full' : available ? 'flex-1' : 'max-h-[300px] min-h-[300px]',
                    isFailedSchedulePost ? 'min-h-[398px]' : '',
                )}
                style={{
                    maxHeight: isMedium ? 'calc(100vh - 184px)' : undefined,
                }}
            >
                {isFailedSchedulePost ? (
                    <div className="mb-6 flex items-center gap-1.5 rounded bg-bg p-3">
                        <InfoCircleIcon variant="filled" width={20} height={20} className="shrink-0 text-main" />
                        <div className="text-left text-xs leading-4 text-main">
                            <Trans>
                                For a failed scheduled post, only the text content can be restored. Please redo the
                                <br />
                                cross @, media uploads, and other actions.
                            </Trans>
                        </div>
                        <CloseIcon
                            width={20}
                            height={20}
                            className="shrink-0 cursor-pointer text-main"
                            onClick={() => {
                                updateIsFailedSchedulePost(false);
                            }}
                        />
                    </div>
                ) : null}
                {showMediaAlert ? (
                    <div className="mb-3 flex items-center gap-1.5 rounded bg-bg px-3 py-2 backdrop-blur-sm">
                        <InfoCircleIcon variant="filled" width={20} height={20} className="shrink-0 text-main" />
                        <p className="min-w-0 flex-1 text-left text-xs leading-4 text-main">
                            <Trans>
                                Note: Cloud drafts save text only. Please upload original images or video again.
                            </Trans>
                        </p>
                        <CloseButton
                            size="md"
                            className="shrink-0 text-main"
                            onClick={() => setShowMediaAlert(false)}
                        />
                    </div>
                ) : null}
                <UploadDropArea
                    className="flex h-full flex-1 flex-col overflow-y-auto overflow-x-hidden rounded-lg bg-bg p-[14px]"
                    loading={loading}
                    onDropFiles={handleDropFiles}
                    style={
                        compositePost.isAnonymous
                            ? {
                                  backgroundImage: isDark
                                      ? "url('/image/ghost-dark.png')"
                                      : "url('/image/ghost-light.png')",
                                  backgroundRepeat: 'no-repeat',
                                  backgroundPosition: 'center center',
                                  backgroundSize: '80px 80px',
                              }
                            : undefined
                    }
                >
                    {scheduleTime && !disableSchedule && envs.external.NEXT_PUBLIC_SCHEDULE_POST === STATUS.Enabled ? (
                        <SchedulePostEntryButton showText />
                    ) : null}
                    {posts.length === 1 ? <ComposeContent post={compositePost} /> : <ComposeThreadContent />}
                </UploadDropArea>
            </div>

            <ComposeActions />

            {available && !isMedium ? <div style={{ height: keyboardHeight + 56 }} /> : null}
        </>
    );
});

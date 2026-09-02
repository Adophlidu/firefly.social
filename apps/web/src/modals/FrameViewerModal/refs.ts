import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type {
    FrameViewerModalCloseProps,
    FrameViewerModalOpenProps,
} from '#/modals/FrameViewerModal/FrameViewerModalContent.js';

export type { FrameViewerModalCloseProps, FrameViewerModalOpenProps };

export type FrameViewerModalRefType = SingletonModalRefCreator<FrameViewerModalOpenProps>;

export const FrameViewerModalRef = new SingletonModal<FrameViewerModalOpenProps, FrameViewerModalCloseProps>();

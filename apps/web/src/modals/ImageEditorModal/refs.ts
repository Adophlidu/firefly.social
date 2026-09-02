import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';

import type { ImageEditorContentProps } from '#/components/ImageEditorContent.js';

export type ImageEditorModalOpenProps = Omit<ImageEditorContentProps, 'open' | 'onSave' | 'onClose'>;

export type ImageEditorModalCloseProps = File | null;

export type ImageEditorModalRefType = SingletonModalRefCreator<ImageEditorModalOpenProps, ImageEditorModalCloseProps>;

export const ImageEditorModalRef = new SingletonModal<ImageEditorModalOpenProps, ImageEditorModalCloseProps>();

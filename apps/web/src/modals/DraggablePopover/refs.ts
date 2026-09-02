import { SingletonModal, type SingletonModalRefCreator } from '@dimensiondev/singleton-modal/SingletonModal';
import type { ReactNode } from 'react';

export interface DraggablePopoverProps {
    backdrop?: boolean;
    content?: ReactNode;
    enableOverflow?: boolean;
    onClose?: () => void;
}

export type DraggablePopoverRefType = SingletonModalRefCreator<DraggablePopoverProps>;

export const DraggablePopoverRef = new SingletonModal<DraggablePopoverProps>();

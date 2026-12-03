import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export type ModalBodyProps = HTMLAttributes<HTMLDivElement>;

export const ModalBody = memo<ModalBodyProps>(function ModalBody({ className, ...rest }) {
    return <div data-slot="modal-body" {...rest} className={cn('p-6 pt-0', className)} />;
});

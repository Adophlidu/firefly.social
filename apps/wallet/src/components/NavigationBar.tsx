import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import type { HTMLProps, ReactNode } from 'react';

import { Button } from '#/components/Button.js';
import { useComeback } from '#/components/useComeback.js';

export function NavigationBar({
    children,
    className,
    onBack,
    backIcon,
    onClose,
}: HTMLProps<'div'> & {
    /**
     * Override default "comeback" behavior.
     * If provided, clicking the back button will call this handler directly.
     */
    onBack?: () => void;
    backIcon?: ReactNode;
    /** Renders a right-aligned close (CloseIcon) button; e.g. the deposit QR exits the flow entirely. */
    onClose?: () => void;
}) {
    const comeback = useComeback();
    return (
        <div
            className={classNames(
                'relative flex h-11 w-full items-center justify-center text-center text-lg font-semibold',
                className,
            )}
        >
            <Button
                variant="ghost"
                size="icon"
                aria-label={t`Back`}
                className="absolute left-2 top-1/2 -translate-y-1/2 [&_svg]:size-6"
                onClick={() => (onBack ? onBack() : comeback())}
            >
                {backIcon ?? <ChevronLeftIcon width={24} height={24} aria-hidden />}
            </Button>
            {children}
            {onClose ? (
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t`Close`}
                    className="absolute right-2 top-1/2 -translate-y-1/2 [&_svg]:size-6"
                    onClick={onClose}
                >
                    <CloseIcon width={24} height={24} aria-hidden />
                </Button>
            ) : null}
        </div>
    );
}

export function NavigationBarRight({ children, className }: HTMLProps<'div'>) {
    return (
        <div className={classNames('absolute right-4 top-1/2 flex -translate-y-1/2 items-center gap-4', className)}>
            {children}
        </div>
    );
}

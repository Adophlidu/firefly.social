import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils';
import { memo } from 'react';

export interface HackedButtonProps extends ClickableButtonProps {}

export const HackedButton = memo(function HackedButton({ className, children, ...rest }: HackedButtonProps) {
    return (
        <ClickableButton
            {...rest}
            className={classNames(
                'border-danger bg-danger text-medium box-border flex h-8 min-w-[112px] cursor-default items-center justify-center rounded-lg border px-5 font-semibold whitespace-nowrap text-white transition-all outline-none',
                className,
            )}
        >
            {children}
        </ClickableButton>
    );
});

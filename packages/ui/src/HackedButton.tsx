import { ClickableButton, type ClickableButtonProps } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

export interface HackedButtonProps extends Omit<ClickableButtonProps, 'children'> {}

export const HackedButton = memo(function HackedButton({ className, ...rest }: HackedButtonProps) {
    return (
        <ClickableButton
            {...rest}
            className={classNames(
                'border-danger bg-danger text-medium box-border flex h-8 min-w-[112px] cursor-default items-center justify-center whitespace-nowrap rounded-lg border px-5 font-semibold text-white outline-none transition-all',
                className,
            )}
        >
            <Trans>Hack / Phish</Trans>
        </ClickableButton>
    );
});

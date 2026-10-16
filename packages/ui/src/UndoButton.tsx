'use client';

import { UndoIcon } from '@dimensiondev/icons/UndoIcon';
import { IconButton, type IconButtonProps } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { Trans, useLingui } from '@lingui/react/macro';
import { type HTMLProps, memo } from 'react';

export interface UndoButtonProps extends Omit<IconButtonProps, 'children'> {
    IconProps?: HTMLProps<SVGElement>;
}

export const UndoButton = memo(function UndoButton({ size = 24, tooltip, IconProps, ...rest }: UndoButtonProps) {
    const { t } = useLingui();

    return (
        <IconButton size={size} tooltip={tooltip ?? <Trans>Back</Trans>} aria-label={t`Back`} {...rest}>
            <UndoIcon
                {...IconProps}
                className={classNames(
                    'text-main',
                    {
                        'cursor-pointer': !rest.disabled,
                    },
                    IconProps?.className,
                )}
                width={size}
                height={size}
            />
        </IconButton>
    );
});

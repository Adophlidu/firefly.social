import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { CircleIcon } from '@dimensiondev/icons/CircleIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import type { SVGProps } from 'react';

export interface CircleCheckboxIconProps extends SVGProps<SVGSVGElement> {
    size?: number;
    checked: boolean;
}

export function CircleCheckboxIcon({ size = 20, checked, className, ...props }: CircleCheckboxIconProps) {
    if (checked)
        return (
            <CheckCircleIcon
                variant="filled"
                width={size}
                height={size}
                {...props}
                className={classNames('text-highlight', className)}
            />
        );

    return (
        <div
            className={classNames('flex items-center justify-center', className)}
            style={{
                width: size,
                height: size,
            }}
        >
            <CircleIcon className="text-secondaryLine" width={size} height={size} {...props} />
        </div>
    );
}

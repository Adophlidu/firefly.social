import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps } from 'react';

export interface FormErrorTextProps extends HTMLProps<HTMLParagraphElement> {}

export function FormErrorText({ className, children, ...rest }: FormErrorTextProps) {
    if (!children) return null;
    return (
        <p className={classNames('text-fail text-xs font-medium leading-4', className)} {...rest}>
            {children}
        </p>
    );
}

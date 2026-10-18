import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps } from 'react';

export interface FormErrorTextProps extends HTMLProps<HTMLParagraphElement> {}

export function FormErrorText({ className, children, ...rest }: FormErrorTextProps) {
    if (!children) return null;
    return (
        <p className={cn('text-fail text-xs font-medium leading-4', className)} {...rest}>
            {children}
        </p>
    );
}

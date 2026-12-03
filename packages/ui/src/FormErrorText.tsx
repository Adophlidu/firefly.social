'use client';

import { cn } from '@dimensiondev/utils/cn';
import type { HTMLProps } from 'react';

import { useField } from '#/Field.js';

export interface FormErrorTextProps extends HTMLProps<HTMLParagraphElement> {}

export function FormErrorText({ className, children, ...rest }: FormErrorTextProps) {
    const { errorId } = useField();
    if (!children) return null;
    // Inside a Field this is the error the control's aria-describedby points at.
    return (
        <p
            id={errorId}
            role={errorId ? 'alert' : undefined}
            className={cn('text-fail text-xs font-medium leading-4', className)}
            {...rest}
        >
            {children}
        </p>
    );
}

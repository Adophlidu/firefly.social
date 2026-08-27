import { classNames } from '@dimensiondev/utils/classNames';
import type { ReactNode } from 'react';

interface SwatchProps {
    label: string;
    children: ReactNode;
    className?: string;
}

export function Swatch({ label, children, className }: SwatchProps) {
    return (
        <div className={classNames('flex flex-col items-start gap-2', className)}>
            <div className="flex min-h-12 w-full items-center">{children}</div>
            <span className="text-xs text-second">{label}</span>
        </div>
    );
}

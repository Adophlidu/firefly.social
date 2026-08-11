import { classNames } from '@dimensiondev/utils/classNames';
import type { HTMLProps } from 'react';

interface EnsNameProps extends HTMLProps<HTMLSpanElement> {
    ens: string;
}

export function EnsName({ ens, className }: EnsNameProps) {
    if (!ens) return null;

    const [name, ...rest] = ens.split('.');
    const suffix = rest.length > 0 ? `.${rest.join('.')}` : '';
    const displayName = name.length > 15 ? `${name.slice(0, 15)}…` : name;

    return (
        <span className={classNames('flex w-full min-w-0', className)}>
            <span className="min-w-0 truncate">{displayName}</span>
            <span className="text-second shrink-0">{suffix}</span>
        </span>
    );
}

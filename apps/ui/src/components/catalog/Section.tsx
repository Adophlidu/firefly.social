import { classNames } from '@dimensiondev/utils/classNames';
import type { ReactNode } from 'react';

interface SectionProps {
    title: string;
    description?: string;
    /** Content wrapper layout. Defaults to a wrapping flex row; pass a grid to lay out fixed-size items evenly. */
    contentClassName?: string;
    children: ReactNode;
}

export function Section({ title, description, contentClassName, children }: SectionProps) {
    return (
        <section className="mb-14">
            <h2 className="text-lg font-semibold">{title}</h2>
            {description ? <p className="mt-1 text-sm text-second">{description}</p> : null}
            <div
                className={classNames(
                    'mt-5 rounded-2xl border border-line bg-bg p-6',
                    contentClassName || 'flex flex-wrap items-start gap-4',
                )}
            >
                {children}
            </div>
        </section>
    );
}

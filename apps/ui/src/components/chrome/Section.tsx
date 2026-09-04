import type { ReactNode } from 'react';

import { PreviewSurface } from '#/components/chrome/PreviewSurface.js';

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
            <div data-preview-frame className="mt-5 rounded-2xl border border-secondaryLine bg-bg p-6">
                <PreviewSurface className={contentClassName || 'flex flex-wrap items-start gap-4'}>
                    {children}
                </PreviewSurface>
            </div>
        </section>
    );
}

import type { ReactNode } from 'react';

import { PreviewSurface } from '#/components/chrome/PreviewSurface.js';
import { UsageCode } from '#/components/chrome/UsageCode.js';

export interface ExampleCardProps {
    label?: string;
    description?: string;
    render: ReactNode;
    usageCode: string;
    usageHtml: string;
}

export function ExampleCard({ label, description, render, usageCode, usageHtml }: ExampleCardProps) {
    return (
        <div className="mt-10 first:mt-0">
            {label ? (
                <div className="mb-3 flex items-baseline gap-2">
                    <h3 className="shrink-0 text-base font-semibold text-main">{label}</h3>
                    {description ? <p className="text-sm text-second">{description}</p> : null}
                </div>
            ) : null}
            <div data-preview-frame className="rounded-2xl border border-secondaryLine bg-transparent p-8">
                <PreviewSurface className="flex flex-wrap items-start gap-4">{render}</PreviewSurface>
            </div>
            <h4 className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wide text-third">Usage</h4>
            <UsageCode code={usageCode} html={usageHtml} />
        </div>
    );
}

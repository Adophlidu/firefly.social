'use client';

import { CodeIcon } from '@dimensiondev/icons/CodeIcon';
import { DocumentTextIcon } from '@dimensiondev/icons/DocumentTextIcon';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { TableIcon } from '@dimensiondev/icons/TableIcon';
import { UploadIcon } from '@dimensiondev/icons/UploadIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { type ComponentType, memo } from 'react';

type Glyph = ComponentType<{ className?: string; variant?: 'outline' | 'filled' }>;

// The kinds the library stores, fanned so the drop target is not a single glyph.
const TILES: ReadonlyArray<{
    name: string;
    icon: Glyph;
    variant?: 'filled';
    className: string;
}> = [
    { name: 'image', icon: ImageIcon, variant: 'filled', className: '-rotate-12 text-highlight' },
    { name: 'document', icon: DocumentTextIcon, variant: 'filled', className: '-translate-y-3 -rotate-6 text-main' },
    {
        name: 'spreadsheet',
        icon: TableIcon,
        variant: 'filled',
        className: '-translate-y-3 rotate-6 text-success',
    },
    { name: 'code', icon: CodeIcon, className: 'rotate-12 text-fireflyBrand' },
];

const tileClassName =
    'flex size-12 items-center justify-center rounded-2xl border border-line bg-lightBg shadow-popover';

export const ArtifactDropOverlay = memo(function ArtifactDropOverlay() {
    return (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-primaryBottom/80 p-6">
            <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl border border-dashed border-main/30 bg-primaryBottom px-8 py-9 text-center shadow-popover">
                <div className="flex flex-col items-center">
                    <div className="flex items-end" aria-hidden>
                        {TILES.map(({ name, icon: Icon, variant, className }, index) => (
                            <div key={name} className={cn(tileClassName, { '-ml-3': index > 0 }, className)}>
                                <Icon className="size-6" variant={variant} />
                            </div>
                        ))}
                    </div>
                    <div
                        className="relative z-10 -mt-4 flex size-11 items-center justify-center rounded-2xl bg-main text-primaryBottom shadow-popover"
                        aria-hidden
                    >
                        <UploadIcon className="size-5" />
                    </div>
                </div>
                <p className="text-lg font-bold text-main">
                    <Trans>Drop files to upload</Trans>
                </p>
            </div>
        </div>
    );
});

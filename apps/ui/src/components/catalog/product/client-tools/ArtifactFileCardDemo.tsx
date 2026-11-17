'use client';

import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { GlobeIcon } from '@dimensiondev/icons/GlobeIcon';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { TableIcon } from '@dimensiondev/icons/TableIcon';
import { ArtifactFileCard, type ArtifactFileCardBusy } from '@dimensiondev/ui/ArtifactFileCard';
import { memo, type ReactNode, useState } from 'react';

interface FileSample {
    title: string;
    meta: string;
    icon: ReactNode;
}

const FILE_SAMPLES: FileSample[] = [
    { title: 'BTC funding report', meta: 'PDF · 248 KB', icon: <DocumentIcon className="size-5" /> },
    { title: 'Stablecoin supply', meta: 'Spreadsheet · 31 KB · Version 3', icon: <TableIcon className="size-5" /> },
    { title: 'Portfolio dashboard', meta: 'Web page · 12 KB', icon: <GlobeIcon className="size-5" /> },
    { title: 'Cover art', meta: 'Image · 1.4 MB · Version 2', icon: <ImageIcon className="size-5" /> },
];

export const ArtifactFileCardDemo = memo(function ArtifactFileCardDemo() {
    const [lastAction, setLastAction] = useState<string | null>(null);
    const sample = FILE_SAMPLES[0]!;

    return (
        <div className="flex w-full flex-col gap-3">
            <ArtifactFileCard
                title={sample.title}
                meta={sample.meta}
                icon={sample.icon}
                onOpen={() => setLastAction(`Opened ${sample.title}`)}
                onDownload={() => setLastAction(`Downloaded ${sample.title}`)}
            />
            {lastAction ? <p className="text-sm text-second">{lastAction}</p> : null}
        </div>
    );
});

export const ArtifactFileCardKindsDemo = memo(function ArtifactFileCardKindsDemo() {
    return (
        <div className="flex w-full flex-col gap-2">
            {FILE_SAMPLES.map((sample) => (
                <ArtifactFileCard
                    key={sample.title}
                    title={sample.title}
                    meta={sample.meta}
                    icon={sample.icon}
                    onOpen={() => undefined}
                    onDownload={() => undefined}
                />
            ))}
        </div>
    );
});

export const ArtifactFileCardBusyDemo = memo(function ArtifactFileCardBusyDemo() {
    const sample = FILE_SAMPLES[1]!;
    const states: ArtifactFileCardBusy[] = ['open', 'download'];

    return (
        <div className="flex w-full flex-col gap-2">
            {states.map((busy) => (
                <ArtifactFileCard
                    key={busy}
                    title={sample.title}
                    meta={sample.meta}
                    icon={sample.icon}
                    busy={busy}
                    onOpen={() => undefined}
                    onDownload={() => undefined}
                />
            ))}
        </div>
    );
});

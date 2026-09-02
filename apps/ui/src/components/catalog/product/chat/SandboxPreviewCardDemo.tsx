'use client';

import { SandboxPreviewCard, type SandboxPreviewCardKind } from '@dimensiondev/ui/SandboxPreviewCard';
import { memo, useState } from 'react';

interface FormatSample {
    title: string;
    kind?: SandboxPreviewCardKind;
}

const FORMAT_SAMPLES: FormatSample[] = [
    { title: 'Index' },
    { title: 'report.pdf', kind: 'pdf' },
    { title: 'README.md', kind: 'markdown' },
    { title: 'photo.png', kind: 'external' },
    { title: 'clip.mp4', kind: 'external' },
    { title: 'track.mp3', kind: 'external' },
    { title: 'data.json', kind: 'external' },
    { title: 'rows.csv', kind: 'external' },
    { title: 'bundle.zip', kind: 'external' },
    { title: 'blob.bin', kind: 'external' },
];

export const SandboxPreviewCardDemo = memo(function SandboxPreviewCardDemo() {
    const [lastAction, setLastAction] = useState<string | null>(null);

    return (
        <div className="flex w-full flex-col gap-3">
            <SandboxPreviewCard
                title="Index"
                onClick={() => setLastAction('Opened Index')}
                onDownload={() => setLastAction('Downloaded Index')}
            />
            {lastAction ? <p className="text-sm text-second">{lastAction}</p> : null}
        </div>
    );
});

export const SandboxPreviewCardFormatsDemo = memo(function SandboxPreviewCardFormatsDemo() {
    return (
        <div className="flex w-full flex-wrap gap-3">
            {FORMAT_SAMPLES.map((sample) => (
                <SandboxPreviewCard
                    key={sample.title}
                    title={sample.title}
                    kind={sample.kind}
                    onClick={() => undefined}
                    onDownload={() => undefined}
                />
            ))}
        </div>
    );
});

export const SandboxPreviewCardBusyDemo = memo(function SandboxPreviewCardBusyDemo() {
    return <SandboxPreviewCard title="Index" busy onDownload={() => undefined} />;
});

export const SandboxPreviewCardExpiredDemo = memo(function SandboxPreviewCardExpiredDemo() {
    return <SandboxPreviewCard title="Index" expired />;
});

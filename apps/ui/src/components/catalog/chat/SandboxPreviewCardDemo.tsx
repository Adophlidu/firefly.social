'use client';

import { SandboxPreviewCard } from '@dimensiondev/ui/SandboxPreviewCard';
import { memo, useState } from 'react';

export const SandboxPreviewCardDemo = memo(function SandboxPreviewCardDemo() {
    const [lastOpened, setLastOpened] = useState<string | null>(null);

    return (
        <div className="flex w-full flex-col gap-3">
            <SandboxPreviewCard title="Index" onClick={() => setLastOpened('Index')} />
            {lastOpened ? <p className="text-sm text-second">{`Opened: ${lastOpened}`}</p> : null}
        </div>
    );
});

export const SandboxPreviewCardBusyDemo = memo(function SandboxPreviewCardBusyDemo() {
    return <SandboxPreviewCard title="Index" busy />;
});

export const SandboxPreviewCardExpiredDemo = memo(function SandboxPreviewCardExpiredDemo() {
    return <SandboxPreviewCard title="Index" expired />;
});

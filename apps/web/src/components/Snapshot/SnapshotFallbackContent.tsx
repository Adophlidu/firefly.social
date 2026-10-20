'use client';

import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { SnapshotCard } from '@dimensiondev/ui/SnapshotCard';
import { Trans } from '@lingui/react/macro';

import { SnapshotMarkup } from '#/components/Markup/SnapshotMarkup.js';
import { IS_APPLE, IS_SAFARI } from '#/constants/browser.js';

export function SnapshotFallbackContent({ title, body }: { title: string; body: string }) {
    return (
        <div>
            <SnapshotCard
                statusSlot={
                    <div className="flex shrink-0 items-center gap-0.5 rounded-full bg-primaryBottom py-0.5 pl-1.5 pr-2 text-xs font-bold leading-4 text-secondary">
                        <LightningIcon width={14} height={14} variant="filled" />
                        <span>
                            <Trans>Not Found</Trans>
                        </span>
                    </div>
                }
                title={title}
                clampHeightFallback={Boolean(IS_SAFARI && IS_APPLE)}
                proposalBody={<SnapshotMarkup>{body}</SnapshotMarkup>}
            />
        </div>
    );
}

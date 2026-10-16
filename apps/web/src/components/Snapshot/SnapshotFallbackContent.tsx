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
                    <div className="flex items-center gap-1 self-start rounded-full bg-lightMain px-3 py-[2px] text-sm leading-[18px] text-lightBottom opacity-40">
                        <LightningIcon width={20} height={20} variant="filled" />
                        <span>
                            <Trans>Not Found</Trans>
                        </span>
                    </div>
                }
                title={title}
                clampHeightFallback={Boolean(IS_SAFARI && IS_APPLE)}
                proposalBody={
                    <SnapshotMarkup className="no-scrollbar overflow-auto text-sm leading-[18px] text-secondary max-md:h-[270px] md:h-[374px]">
                        {body}
                    </SnapshotMarkup>
                }
            />
        </div>
    );
}

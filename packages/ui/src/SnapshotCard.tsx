'use client';

import type { SnapshotState } from '@dimensiondev/enums';
import { classNames } from '@dimensiondev/utils/classNames';
import { Tab, TabGroup, TabList, TabPanel, TabPanels } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { type ReactNode, useState } from 'react';

import { ClickableArea } from '#/ClickableArea.js';
import { SnapshotStatus } from '#/SnapshotStatus.js';

export interface SnapshotCardProps {
    /** Renders `<SnapshotStatus>` above the title. Omit together with `statusSlot` for no pill. */
    status?: SnapshotState;
    /** Custom pill in place of `<SnapshotStatus>` — e.g. a "Not Found" fallback. Takes precedence over `status`. */
    statusSlot?: ReactNode;
    /** Proposal title. */
    title: ReactNode;
    /** Safari on Apple ignores the two-line `line-clamp` height — pass `IS_SAFARI && IS_APPLE`. */
    clampHeightFallback?: boolean;
    /** Space avatar + "space by author" + timestamp row. Omit on a fallback card. */
    spaceHeader?: ReactNode;
    /** Rendered in the "Proposal" tab — the app passes its Snapshot markdown renderer. */
    proposalBody: ReactNode;
    /** Rendered in the "Votes" tab — pass `<SnapshotResults>`. Omit to leave the tab empty. */
    results?: ReactNode;
    /** Vote choices + submit button, shown below the tabs. Omit for a read-only card. */
    votePanel?: ReactNode;
    className?: string;
}

/**
 * Presentational shell for a Snapshot proposal card: status pill, clamped title,
 * an optional space/author row, and a Proposal / Votes tab group. apps/web wires
 * the real proposal data, markdown, results, and the wallet-backed vote panel in
 * `components/Snapshot/SnapshotBody.tsx`, and the not-found variant in
 * `components/Snapshot/SnapshotFallbackContent.tsx`.
 */
export function SnapshotCard({
    status,
    statusSlot,
    title,
    clampHeightFallback = false,
    spaceHeader,
    proposalBody,
    results,
    votePanel,
    className,
}: SnapshotCardProps) {
    const [currentTabIndex, setCurrentTabIndex] = useState(0);

    const tabs = [<Trans key="proposal">Proposal</Trans>, <Trans key="votes">Votes</Trans>];

    return (
        <ClickableArea
            className={classNames(
                'border-line bg-bg text-main relative mt-[6px] flex flex-col gap-2 rounded-2xl border p-3 text-left',
                className,
            )}
        >
            {statusSlot ?? (status ? <SnapshotStatus status={status} className="self-start" /> : null)}
            <h3
                className={classNames('text-main line-clamp-2 text-left text-[20px] font-bold leading-[22px]', {
                    'max-h-[40px]': clampHeightFallback,
                })}
            >
                {title}
            </h3>
            {spaceHeader}

            <div>
                <TabGroup selectedIndex={currentTabIndex} onChange={setCurrentTabIndex}>
                    <TabList className="flex w-full rounded-t-xl bg-none">
                        {tabs.map((label, i) => (
                            <Tab
                                className={classNames(
                                    'flex-1 rounded-t-xl px-4 py-2 text-base font-bold leading-5 outline-none',
                                    {
                                        'text-secondary': currentTabIndex !== i,
                                        'bg-primaryBottom text-main': currentTabIndex === i,
                                    },
                                )}
                                key={i}
                            >
                                {label}
                            </Tab>
                        ))}
                    </TabList>
                    <TabPanels className="bg-primaryBottom rounded-b-xl p-4">
                        <TabPanel>{proposalBody}</TabPanel>
                        <TabPanel>{results}</TabPanel>
                    </TabPanels>
                </TabGroup>
            </div>
            {votePanel}
        </ClickableArea>
    );
}

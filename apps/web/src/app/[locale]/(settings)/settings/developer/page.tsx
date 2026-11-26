'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import type { ReactNode } from 'react';

import { SettingsSection } from '#/app/[locale]/(settings)/components/Section.js';
import { useListFixture } from '#/hooks/useForcedListQueryResult.js';
import { type ListFixture, useDeveloperSettingsState } from '#/store/useDeveloperSettingsStore.js';

function GroupHeader({ title, description }: { title: ReactNode; description: ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <h2 className="text-base font-bold leading-5 text-main">{title}</h2>
            <p className="text-medium leading-[18px] text-second">{description}</p>
        </div>
    );
}

const LIST_FIXTURE_OPTIONS: Array<{ value: ListFixture; label: ReactNode; description: ReactNode }> = [
    {
        value: 'live',
        label: <Trans id="settings.developer.lists.live">Live data</Trans>,
        description: <Trans id="settings.developer.lists.live.description">Lists show what the APIs return.</Trans>,
    },
    {
        value: 'empty',
        label: <Trans id="settings.developer.lists.empty">Empty</Trans>,
        description: <Trans id="settings.developer.lists.empty.description">Lists show their empty placeholder.</Trans>,
    },
    {
        value: 'error',
        label: <Trans id="settings.developer.lists.error">Error</Trans>,
        description: <Trans id="settings.developer.lists.error.description">Lists show their error placeholder.</Trans>,
    },
];

export default function DeveloperSettingsPage() {
    const listFixture = useListFixture();
    const updateListFixture = useDeveloperSettingsState.use.updateListFixture();

    return (
        <SettingsSection title={<Trans id="settings.developer">Developer</Trans>}>
            <div className="flex w-full max-w-[640px] flex-col gap-8 self-start">
                <section className="flex flex-col gap-4">
                    <GroupHeader
                        title={<Trans id="settings.developer.lists">List data</Trans>}
                        description={
                            <Trans id="settings.developer.lists.description">
                                Show every list as if its request returned no items, or failed. Sign in first when a
                                list asks you to.
                            </Trans>
                        }
                    />
                    <div
                        role="radiogroup"
                        className="flex flex-col divide-y divide-line overflow-hidden rounded-xl border border-line"
                    >
                        {LIST_FIXTURE_OPTIONS.map((option) => {
                            const selected = option.value === listFixture;
                            return (
                                <ClickableButton
                                    key={option.value}
                                    role="radio"
                                    aria-checked={selected}
                                    className="flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-bg"
                                    onClick={() => {
                                        if (selected) return;
                                        updateListFixture(option.value);
                                    }}
                                >
                                    <span className="min-w-0">
                                        <span
                                            className={cn(
                                                'block truncate text-medium leading-[18px] text-main',
                                                selected ? 'font-bold' : 'font-normal',
                                            )}
                                        >
                                            {option.label}
                                        </span>
                                        <span className="mt-1 block text-medium leading-[18px] text-second">
                                            {option.description}
                                        </span>
                                    </span>
                                    {selected ? (
                                        <CheckIcon className="shrink-0 text-highlight" width={20} height={20} />
                                    ) : null}
                                </ClickableButton>
                            );
                        })}
                    </div>
                </section>
            </div>
        </SettingsSection>
    );
}

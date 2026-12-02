'use client';

import { CheckIcon } from '@dimensiondev/icons/CheckIcon';
import { ChevronDownIcon } from '@dimensiondev/icons/ChevronDownIcon';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MenuListItem } from '@dimensiondev/ui/MenuListItem';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { Switch } from '@dimensiondev/ui/Switch';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { MenuButton, MenuItem, Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode, useContext, useMemo } from 'react';

import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { isTakesFilterActive, listTakeOutcomeOptions } from '#/helpers/takes/takesFilter.js';
import { type TakesFilterSurface, useTakesFilterStore } from '#/store/useTakesFilterStore.js';

interface SelectorOption {
    value: string;
    label: ReactNode;
}

const ALL = '';

function FilterSelector({
    title,
    options,
    value,
    onChange,
}: {
    title: ReactNode;
    options: SelectorOption[];
    value: string;
    onChange: (value: string) => void;
}) {
    const current = options.find((option) => option.value === value) ?? options[0];
    return (
        <div className="flex flex-col gap-3">
            <div className="text-sm leading-5 text-second">{title}</div>
            <MoreActionMenu
                menuButton={
                    <MenuButton className="flex h-11 w-full items-center justify-between gap-2 rounded-lg bg-lightBg px-3 text-left text-sm font-semibold leading-5 text-main outline-none focus-visible:ring-2 focus-visible:ring-highlight">
                        <span className="truncate">{current?.label}</span>
                        <ChevronDownIcon className="size-4 shrink-0" />
                    </MenuButton>
                }
            >
                <MenuGroup
                    dense
                    anchor="bottom start"
                    className="mt-1 max-h-72 w-[var(--button-width)] overflow-y-auto"
                >
                    {options.map((option) => (
                        <MenuItem key={option.value}>
                            {({ close }) => (
                                <MenuListItem
                                    title={<span className="block truncate">{option.label}</span>}
                                    trailing={
                                        option.value === current?.value ? (
                                            <CheckIcon className="size-4 shrink-0 text-highlight" />
                                        ) : null
                                    }
                                    onClick={() => {
                                        close();
                                        if (option.value !== current?.value) onChange(option.value);
                                    }}
                                />
                            )}
                        </MenuItem>
                    ))}
                </MenuGroup>
            </MoreActionMenu>
        </div>
    );
}

const OutcomeSelector = memo(function OutcomeSelector() {
    const { event } = useContext(PredictionContext);
    const outcome = useTakesFilterStore((state) => state.filters.prediction.outcome);
    const setFilter = useTakesFilterStore((state) => state.setFilter);
    const outcomes = useMemo(() => listTakeOutcomeOptions(event?.markets), [event?.markets]);

    return (
        <FilterSelector
            title={<Trans>Outcome filter</Trans>}
            options={[
                { value: ALL, label: <Trans>All outcomes</Trans> },
                ...outcomes.map((option) => ({
                    value: `${option.conditionId}:${option.outcomeIndex}`,
                    label: option.label,
                })),
            ]}
            value={outcome ? `${outcome.conditionId}:${outcome.outcomeIndex}` : ALL}
            onChange={(value) => {
                const option = outcomes.find((item) => `${item.conditionId}:${item.outcomeIndex}` === value);
                setFilter('prediction', {
                    outcome: option ? { conditionId: option.conditionId, outcomeIndex: option.outcomeIndex } : null,
                });
            }}
        />
    );
});

/**
 * The funnel at the right of a detail page's tab row while its Takes tab is
 * open (Figma `89442:180610` / `180820`): "Only users with positions", plus an
 * outcome selector on prediction pages. The Takes list reads the same store.
 */
export const TakesFilterButton = memo(function TakesFilterButton({ surface }: { surface: TakesFilterSurface }) {
    const filter = useTakesFilterStore((state) => state.filters[surface]);
    const setFilter = useTakesFilterStore((state) => state.setFilter);

    return (
        <Popover className="relative flex shrink-0 items-center justify-center">
            <Tooltip content={<Trans>Filter</Trans>} placement="top">
                <PopoverButton
                    aria-label={t`Filter`}
                    data-active={isTakesFilterActive(filter) || undefined}
                    className="rounded p-2 text-main outline-none focus-visible:ring-2 focus-visible:ring-highlight data-[active]:text-highlight"
                >
                    <FilterIcon width={24} height={24} />
                </PopoverButton>
            </Tooltip>
            <PopoverPanel
                anchor="bottom end"
                transition
                className="z-50 flex w-80 flex-col gap-4 rounded-2xl bg-lightBottom p-4 text-main shadow-lightS3 dark:bg-darkBottom"
            >
                <label className="flex cursor-pointer items-center justify-between gap-3">
                    <span className="text-sm font-semibold leading-5">
                        <Trans>Only users with positions</Trans>
                    </span>
                    <Switch
                        size="sm"
                        checked={filter.onlyWithPositions}
                        onChange={(checked) => setFilter(surface, { onlyWithPositions: checked })}
                    />
                </label>
                {surface === 'prediction' ? <OutcomeSelector /> : null}
            </PopoverPanel>
        </Popover>
    );
});

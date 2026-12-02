'use client';

import { ActivitiesPlatform, Locale } from '@dimensiondev/enums';
import { FilterIcon } from '@dimensiondev/icons/FilterIcon';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useMemo } from 'react';

import { TypeFilter } from '#/components/TypeFilter/index.js';
import { useHomeActivityPlatformParams } from '#/hooks/useHomeFeedParams.js';
import { useLocale } from '#/hooks/useLocale.js';
import { captureArticlePlatformFilterTabEvent } from '#/providers/telemetry/captureFilterTabEvent.js';
import { ActivitiesFilterNamespace, useActivitiesFilterStore } from '#/store/useActivitiesFilterStore.js';

interface ActivitiesFilterProps {
    namespace: ActivitiesFilterNamespace;
    hasLimo?: boolean;
    hasMatters?: boolean;
}

export const ActivitiesFilter = memo<ActivitiesFilterProps>(function ActivitiesFilter({
    namespace,
    hasLimo = false,
    hasMatters = true,
}) {
    if (namespace === ActivitiesFilterNamespace.Home) {
        return <HomeActivitiesFilter hasMatters={hasMatters} />;
    }

    return <PersistedActivitiesFilter namespace={namespace} hasLimo={hasLimo} hasMatters={hasMatters} />;
});

function useValidPlatforms({ hasLimo, hasMatters }: { hasLimo: boolean; hasMatters: boolean }) {
    const locale = useLocale();
    return useMemo(() => {
        const isChinese = locale === Locale.zhHans || locale === Locale.zhHant;

        return [
            {
                platform: ActivitiesPlatform.Snapshot,
                label: <Trans>Snapshot DAO</Trans>,
            },
            {
                platform: ActivitiesPlatform.Paragraph,
                label: <Trans>Paragraph article</Trans>,
            },
            {
                platform: ActivitiesPlatform.Limo,
                label: <Trans>Limo article</Trans>,
            },
            {
                platform: ActivitiesPlatform.Matters,
                label: <Trans>Matters article</Trans>,
            },
        ].filter((x) => {
            if (!hasLimo && x.platform === ActivitiesPlatform.Limo) return false;
            if (x.platform === ActivitiesPlatform.Matters && (!hasMatters || !isChinese)) return false;
            return true;
        });
    }, [hasLimo, hasMatters, locale]);
}

function HomeActivitiesFilter({ hasMatters }: { hasMatters: boolean }) {
    // Home routes intentionally do not expose Limo; Paragraph represents both
    // Paragraph and the legacy Mirror article source.
    const validPlatforms = useValidPlatforms({ hasLimo: false, hasMatters });
    const availablePlatforms = useMemo(() => validPlatforms.map(({ platform }) => platform), [validPlatforms]);
    const { selectedPlatforms, setSelectedPlatforms } = useHomeActivityPlatformParams(availablePlatforms);

    return (
        <ActivitiesFilterPopover
            namespace={ActivitiesFilterNamespace.Home}
            selectedPlatforms={selectedPlatforms}
            setSelectedPlatforms={setSelectedPlatforms}
            validPlatforms={validPlatforms}
        />
    );
}

function PersistedActivitiesFilter({
    namespace,
    hasLimo,
    hasMatters,
}: Required<Pick<ActivitiesFilterProps, 'namespace' | 'hasLimo' | 'hasMatters'>>) {
    const { selectedPlatforms, setSelectedPlatforms } = useActivitiesFilterStore(
        namespace,
        !hasLimo ? [ActivitiesPlatform.Limo] : undefined,
    );
    const validPlatforms = useValidPlatforms({ hasLimo, hasMatters });

    useEffect(() => {
        const validPlatformValues = validPlatforms.map((x) => x.platform);
        const invalidSelectedPlatforms = selectedPlatforms.filter(
            (platform) => !validPlatformValues.includes(platform),
        );

        if (invalidSelectedPlatforms.length > 0) {
            const newSelectedPlatforms = selectedPlatforms.filter((platform) => validPlatformValues.includes(platform));
            setSelectedPlatforms(newSelectedPlatforms);
        }
    }, [validPlatforms, selectedPlatforms, setSelectedPlatforms]);

    return (
        <ActivitiesFilterPopover
            namespace={namespace}
            selectedPlatforms={selectedPlatforms}
            setSelectedPlatforms={setSelectedPlatforms}
            validPlatforms={validPlatforms}
        />
    );
}

function ActivitiesFilterPopover({
    namespace,
    selectedPlatforms,
    setSelectedPlatforms,
    validPlatforms,
}: {
    namespace: ActivitiesFilterNamespace;
    selectedPlatforms: ActivitiesPlatform[];
    setSelectedPlatforms: (platforms: ActivitiesPlatform[]) => void;
    validPlatforms: Array<{ label: React.ReactNode; platform: ActivitiesPlatform }>;
}) {
    return (
        <Popover className="relative flex items-center justify-center">
            <Tooltip content={<Trans>Filter</Trans>} placement="top">
                <PopoverButton
                    aria-label={t`Filter`}
                    className="rounded p-2 outline-none focus-visible:ring-2 focus-visible:ring-highlight"
                >
                    <FilterIcon width={24} height={24} />
                </PopoverButton>
            </Tooltip>
            <PopoverPanel
                className="absolute right-0 top-10 z-50 flex min-w-[220px] flex-col gap-2 rounded-lg bg-lightBottom text-main shadow-lightS3 dark:bg-darkBottom"
                transition
            >
                <div className="flex flex-col gap-4 p-4">
                    <TypeFilter
                        multiple
                        options={validPlatforms.map((x) => {
                            return { value: x.platform, label: x.label };
                        })}
                        selectedOptions={selectedPlatforms}
                        onOptionsChange={(platforms: ActivitiesPlatform[]) => {
                            setSelectedPlatforms(platforms);
                            captureArticlePlatformFilterTabEvent(namespace, platforms);
                        }}
                    />
                </div>
            </PopoverPanel>
        </Popover>
    );
}

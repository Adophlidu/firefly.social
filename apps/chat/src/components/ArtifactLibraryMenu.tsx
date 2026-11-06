'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChevronLeftIcon } from '@dimensiondev/icons/ChevronLeftIcon';
import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { SortIcon } from '@dimensiondev/icons/SortIcon';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { MenuOptionItem, MenuStayOpenItem } from '@dimensiondev/ui/MenuActionItem';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { MoreActionMenu } from '@dimensiondev/ui/MoreActionMenu';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useState } from 'react';

import { artifactKindLabel } from '#/lib/artifactKindLabel.js';
import {
    ARTIFACT_KINDS,
    ARTIFACT_OTHER_KIND,
    type ArtifactCreatedWithin,
    type ArtifactFilters,
    type ArtifactSort,
    isArtifactFilterActive,
} from '#/lib/artifacts.js';

const CREATED_WITHIN_OPTIONS = [
    'any',
    'day',
    'week',
    'month',
    'year',
] as const satisfies readonly ArtifactCreatedWithin[];

type Section = 'sort' | 'type' | 'created';

function MenuDivider() {
    return <div role="separator" className="mx-3 my-1 h-px bg-line" />;
}

function SubmenuValue({ children }: { children: ReactNode }) {
    return (
        <span className="flex items-center gap-1 text-[13px] font-medium text-second">
            {children}
            <ChevronRightIcon className="size-4 shrink-0" />
        </span>
    );
}

function SectionRow({
    title,
    value,
    open,
    hoverOpens,
    onOpen,
}: {
    title: string;
    value: string;
    open: boolean;
    /** A narrow screen drills in on click. Hover would swap the panel while the pointer is still on the row. */
    hoverOpens: boolean;
    onOpen: (row: HTMLDivElement) => void;
}) {
    const openFrom = (row: HTMLDivElement) => onOpen(row);
    return (
        <MenuStayOpenItem
            title={title}
            className={open ? 'bg-bg' : undefined}
            aria-expanded={open}
            aria-haspopup="menu"
            trailing={<SubmenuValue>{value}</SubmenuValue>}
            onHover={hoverOpens ? openFrom : undefined}
            onSelect={openFrom}
        />
    );
}

const MENU_CARD = 'rounded-2xl border border-line bg-primaryBottom py-1.5 shadow-popover';
const SUBMENU_CARD = `${MENU_CARD} max-h-[min(20rem,70vh)] min-w-52 overflow-y-auto overscroll-contain`;

/**
 * Headless pins `overflow: auto` on the menu, which clips a panel drawn outside it.
 * The submenu sits in the menu instead, as its own card, so the menu grows to hold both.
 */
function Submenu({ top, children }: { top: number; children: ReactNode }) {
    return (
        <div className="shrink-0 pr-2" style={{ paddingTop: top }}>
            <div className={SUBMENU_CARD}>{children}</div>
        </div>
    );
}

function TypeRow({
    kind,
    count,
    selected,
    onToggle,
}: {
    kind: string;
    count: number;
    selected: boolean;
    onToggle: (kind: string) => void;
}) {
    return (
        <MenuStayOpenItem
            icon={<CircleCheckboxIcon size={16} checked={selected} aria-hidden />}
            title={artifactKindLabel(kind)}
            aria-checked={selected}
            trailing={<span className="text-[13px] font-medium tabular-nums text-second">{count}</span>}
            onSelect={() => onToggle(kind)}
        />
    );
}

interface ArtifactLibraryMenuProps {
    sort: ArtifactSort;
    onSortChange: (sort: ArtifactSort) => void;
    filters: ArtifactFilters;
    onFiltersChange: (filters: ArtifactFilters) => void;
    kindCounts: ReadonlyMap<string, number>;
}

export const ArtifactLibraryMenu = memo(function ArtifactLibraryMenu({
    sort,
    onSortChange,
    filters,
    onFiltersChange,
    kindCounts,
}: ArtifactLibraryMenuProps) {
    const { t } = useLingui();
    // Below the `md` breakpoint the flyout has no room, so the section replaces the menu.
    const narrow = useIsMedium('max');
    const [section, setSection] = useState<Section | null>(null);
    const [sectionTop, setSectionTop] = useState(0);
    const filtersActive = isArtifactFilterActive(filters);

    const sortOptions: ReadonlyArray<{ value: ArtifactSort; label: string }> = [
        { value: 'updated', label: t`Last updated` },
        { value: 'created', label: t`Date created` },
        { value: 'name', label: t`Name` },
    ];
    const createdLabels: Record<ArtifactCreatedWithin, string> = {
        any: t`Any time`,
        day: t`Today`,
        week: t`Last 7 days`,
        month: t`Last 30 days`,
        year: t`Last year`,
    };
    const sortLabel = sortOptions.find((option) => option.value === sort)?.label ?? '';
    const typeLabel =
        filters.kinds.length === 0
            ? t`Any`
            : filters.kinds.length === 1
              ? artifactKindLabel(filters.kinds[0] ?? '')
              : plural(filters.kinds.length, { one: '# type', other: '# types' });
    const showOther = (kindCounts.get(ARTIFACT_OTHER_KIND) ?? 0) > 0 || filters.kinds.includes(ARTIFACT_OTHER_KIND);

    const openSection = (next: Section) => (row: HTMLDivElement) => {
        const panel = row.closest('[role="menu"]');
        const top =
            panel instanceof HTMLElement
                ? row.getBoundingClientRect().top - panel.getBoundingClientRect().top - panel.clientTop
                : row.offsetTop;
        setSection(next);
        setSectionTop(top);
    };

    const toggleKind = (kind: string) => {
        const kinds = filters.kinds.includes(kind)
            ? filters.kinds.filter((item) => item !== kind)
            : [...filters.kinds, kind];
        onFiltersChange({ ...filters, kinds });
    };

    const sortList = sortOptions.map((option) => (
        <MenuOptionItem
            key={option.value}
            title={option.label}
            selected={option.value === sort}
            onSelect={() => onSortChange(option.value)}
        />
    ));
    const createdList = CREATED_WITHIN_OPTIONS.map((option) => (
        <MenuOptionItem
            key={option}
            title={createdLabels[option]}
            selected={option === filters.createdWithin}
            onSelect={() => onFiltersChange({ ...filters, createdWithin: option })}
        />
    ));
    const typeList = (
        <>
            {ARTIFACT_KINDS.map((kind) => (
                <TypeRow
                    key={kind}
                    kind={kind}
                    count={kindCounts.get(kind) ?? 0}
                    selected={filters.kinds.includes(kind)}
                    onToggle={toggleKind}
                />
            ))}
            {showOther ? (
                <>
                    <MenuDivider />
                    <TypeRow
                        kind={ARTIFACT_OTHER_KIND}
                        count={kindCounts.get(ARTIFACT_OTHER_KIND) ?? 0}
                        selected={filters.kinds.includes(ARTIFACT_OTHER_KIND)}
                        onToggle={toggleKind}
                    />
                </>
            ) : null}
        </>
    );

    const sectionList = section === 'sort' ? sortList : section === 'type' ? typeList : createdList;
    const sectionTitle = section === 'sort' ? t`Sort by` : section === 'type' ? t`Type` : t`Date created`;

    const drillIn = narrow && section !== null;

    return (
        <MoreActionMenu
            tooltip={t`Sort and filter`}
            buttonProps={{ 'aria-label': t`Sort and filter` }}
            buttonClassName="h-9 gap-1.5 rounded-full px-3 text-medium font-bold text-main hover:bg-lightBg"
            button={
                <>
                    <span className="relative flex">
                        <SortIcon className="size-4" />
                        {filtersActive ? (
                            <span className="absolute -right-1 -top-1 size-1.5 rounded-full bg-highlight" />
                        ) : null}
                    </span>
                    <span className="max-md:sr-only">{sortLabel}</span>
                </>
            }
            onMenuOpenChange={(open) => {
                if (!open) setSection(null);
            }}
        >
            <MenuGroup
                dense
                className={
                    drillIn || section === null
                        ? 'relative mt-1 min-w-60'
                        : 'relative mt-1 border-0 bg-transparent p-0 shadow-none'
                }
            >
                {drillIn ? (
                    <>
                        <MenuStayOpenItem
                            icon={<ChevronLeftIcon className="size-4 shrink-0" />}
                            title={sectionTitle}
                            onSelect={() => setSection(null)}
                        />
                        <MenuDivider />
                        {sectionList}
                    </>
                ) : (
                    <div className="flex items-start">
                        {section !== null ? <Submenu top={sectionTop}>{sectionList}</Submenu> : null}
                        <div className={section === null ? 'min-w-60' : `${MENU_CARD} min-w-60`}>
                            <SectionRow
                                title={t`Sort by`}
                                value={sortLabel}
                                open={section === 'sort'}
                                hoverOpens={!narrow}
                                onOpen={openSection('sort')}
                            />
                            <MenuDivider />
                            <SectionRow
                                title={t`Type`}
                                value={typeLabel}
                                open={section === 'type'}
                                hoverOpens={!narrow}
                                onOpen={openSection('type')}
                            />
                            <SectionRow
                                title={t`Date created`}
                                value={createdLabels[filters.createdWithin]}
                                open={section === 'created'}
                                hoverOpens={!narrow}
                                onOpen={openSection('created')}
                            />
                        </div>
                    </div>
                )}
            </MenuGroup>
        </MoreActionMenu>
    );
});

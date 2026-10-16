'use client';

import { ChevronRightIcon } from '@dimensiondev/icons/ChevronRightIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { usePathname } from 'next/navigation.js';
import { memo, useEffect, useMemo, useRef, useState } from 'react';

import { DESIGN_NAV } from '#/catalog/design-nav.js';
import { CATALOG_SECTIONS, type CatalogNavCategory, type CatalogNavGroup } from '#/catalog/types.js';
import { Link } from '#/esm/Link.js';

/** Expand-state key for a design sub-category — namespaced so it can't collide with a category slug. */
function designGroupKey(groupSlug: string) {
    return `design/${groupSlug}`;
}

interface NavLinkProps {
    href: string;
    active: boolean;
    children: string;
    onNavigate?: () => void;
    nested?: boolean;
}

const NavLink = memo(function NavLink({ href, active, children, onNavigate, nested = false }: NavLinkProps) {
    return (
        <Link
            href={href}
            onClick={onNavigate}
            className={classNames(
                'block truncate rounded-lg py-1.5 text-sm transition-colors',
                nested ? 'pl-6 pr-3' : 'px-3',
                active ? 'bg-lightBg font-medium text-fireflyBrand' : 'text-second hover:text-main',
            )}
        >
            {children}
        </Link>
    );
});

function groupKey(categorySlug: string, groupSlug: string) {
    return `${categorySlug}/${groupSlug}`;
}

export interface SidebarProps {
    catalogNav: readonly CatalogNavCategory[];
    /** Called after a link is clicked — lets the mobile drawer close itself. */
    onNavigate?: () => void;
    /** Autofocus the filter input (desktop catalog only — avoid competing with the mobile drawer). */
    autoFocus?: boolean;
    className?: string;
}

export const Sidebar = memo(function Sidebar({ catalogNav, onNavigate, autoFocus = false, className }: SidebarProps) {
    const pathname = usePathname();
    const searchRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!autoFocus) return;
        searchRef.current?.focus();
    }, [autoFocus]);

    const activeCategorySlug = useMemo(
        () =>
            catalogNav.find((category) => pathname === `/${category.slug}` || pathname.startsWith(`/${category.slug}/`))
                ?.slug,
        [catalogNav, pathname],
    );
    const activeGroupKey = useMemo(() => {
        for (const category of catalogNav) {
            for (const group of category.groups ?? []) {
                if (group.entries.some((entry) => pathname === `/${category.slug}/${entry.slug}`)) {
                    return groupKey(category.slug, group.slug);
                }
            }
        }

        return undefined;
    }, [catalogNav, pathname]);
    const activeDesignGroupKey = useMemo(() => {
        const group = DESIGN_NAV.find((item) => item.entries.some((entry) => pathname === entry.href));
        return group ? designGroupKey(group.slug) : undefined;
    }, [pathname]);

    const [expanded, setExpanded] = useState<Set<string>>(() => {
        const initial = new Set<string>();
        if (activeCategorySlug) initial.add(activeCategorySlug);
        if (activeGroupKey) initial.add(activeGroupKey);
        if (activeDesignGroupKey) initial.add(activeDesignGroupKey);
        return initial;
    });

    // Sidebar lives in the root layout and stays mounted across client-side
    // navigations, so the initializer above only runs once. Re-expand on every
    // pathname change too, or navigating into a category that was never
    // expanded (e.g. via a footer prev/next link) hides the active entry.
    useEffect(() => {
        setExpanded((prev) => {
            const next = new Set(prev);
            let changed = false;
            if (activeCategorySlug && !next.has(activeCategorySlug)) {
                next.add(activeCategorySlug);
                changed = true;
            }
            if (activeGroupKey && !next.has(activeGroupKey)) {
                next.add(activeGroupKey);
                changed = true;
            }
            if (activeDesignGroupKey && !next.has(activeDesignGroupKey)) {
                next.add(activeDesignGroupKey);
                changed = true;
            }
            return changed ? next : prev;
        });
    }, [activeCategorySlug, activeGroupKey, activeDesignGroupKey]);

    const [query, setQuery] = useState('');
    const normalizedQuery = query.trim().toLowerCase();
    const isFiltering = normalizedQuery.length > 0;
    const visibleCategories = useMemo(() => {
        if (!isFiltering) return catalogNav;
        return catalogNav
            .map((category) => {
                const entries = category.entries.filter((entry) => entry.title.toLowerCase().includes(normalizedQuery));
                const groups = (category.groups ?? [])
                    .map((group) => {
                        const matchGroup = group.label.toLowerCase().includes(normalizedQuery);
                        return {
                            ...group,
                            entries: matchGroup
                                ? group.entries
                                : group.entries.filter((entry) => entry.title.toLowerCase().includes(normalizedQuery)),
                        };
                    })
                    .filter((group) => group.entries.length > 0);
                return { ...category, entries, groups };
            })
            .filter((category) => category.entries.length > 0 || (category.groups?.length ?? 0) > 0);
    }, [catalogNav, isFiltering, normalizedQuery]);

    const visibleDesignGroups = useMemo(() => {
        if (!isFiltering) return DESIGN_NAV;
        return DESIGN_NAV.map((group) => {
            const matchGroup = group.label.toLowerCase().includes(normalizedQuery);
            return {
                ...group,
                entries: matchGroup
                    ? group.entries
                    : group.entries.filter((entry) => entry.title.toLowerCase().includes(normalizedQuery)),
            };
        }).filter((group) => group.entries.length > 0);
    }, [isFiltering, normalizedQuery]);

    const toggleExpanded = (slug: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(slug)) {
                next.delete(slug);
            } else {
                next.add(slug);
            }
            return next;
        });
    };

    return (
        <nav aria-label="Catalog" className={classNames('flex min-h-0 flex-col', className)}>
            <div className="shrink-0 px-6 pb-4 pt-8">
                <div className="relative">
                    <SearchIcon
                        className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-third"
                        aria-hidden
                    />
                    <input
                        ref={searchRef}
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Filter components…"
                        aria-label="Filter components"
                        autoFocus={autoFocus}
                        className="w-full rounded-lg border border-secondaryLine bg-thirdMain py-1.5 pl-8 pr-3 text-sm text-main placeholder:text-third focus:border-fireflyBrand focus:outline-none"
                    />
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                {visibleCategories.length === 0 && visibleDesignGroups.length === 0 ? (
                    <p className="px-3 text-sm text-third">No components match &quot;{query}&quot;.</p>
                ) : null}
                {CATALOG_SECTIONS.map((section) => {
                    const sectionCategories = visibleCategories.filter((category) => category.section === section.id);
                    const sectionDesignGroups = section.id === 'design' ? visibleDesignGroups : [];
                    if (sectionCategories.length === 0 && sectionDesignGroups.length === 0) return null;
                    return (
                        <div key={section.id} className="mb-4">
                            <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-third">
                                {section.label}
                            </p>
                            {sectionDesignGroups.map((group) => {
                                const expandKey = designGroupKey(group.slug);
                                const isOpen = isFiltering || expanded.has(expandKey);
                                return (
                                    <div key={group.slug} className="mb-1">
                                        <button
                                            type="button"
                                            onClick={() => toggleExpanded(expandKey)}
                                            aria-expanded={isOpen}
                                            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-main"
                                        >
                                            <span className="truncate">{group.label}</span>
                                            <ChevronRightIcon
                                                className={classNames('size-3 shrink-0 transition-transform', {
                                                    'rotate-90': isOpen,
                                                })}
                                                aria-hidden
                                            />
                                        </button>
                                        {isOpen ? (
                                            <ul className="mb-2 mt-1 flex flex-col gap-0.5">
                                                {group.entries.map((entry) => (
                                                    <li key={entry.slug}>
                                                        <NavLink
                                                            href={entry.href}
                                                            active={pathname === entry.href}
                                                            onNavigate={onNavigate}
                                                        >
                                                            {entry.title}
                                                        </NavLink>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : null}
                                    </div>
                                );
                            })}
                            {sectionCategories.map((category) => {
                                const isOpen = isFiltering || expanded.has(category.slug);
                                return (
                                    <div key={category.slug} className="mb-1">
                                        <button
                                            type="button"
                                            onClick={() => toggleExpanded(category.slug)}
                                            aria-expanded={isOpen}
                                            className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-main"
                                        >
                                            <span className="truncate">{category.label}</span>
                                            <ChevronRightIcon
                                                className={classNames('size-3 shrink-0 transition-transform', {
                                                    'rotate-90': isOpen,
                                                })}
                                                aria-hidden
                                            />
                                        </button>
                                        {isOpen ? (
                                            <ul className="mb-2 mt-1 flex flex-col gap-0.5">
                                                {category.entries.map((entry) => {
                                                    const href = `/${category.slug}/${entry.slug}`;
                                                    return (
                                                        <li key={entry.slug}>
                                                            <NavLink
                                                                href={href}
                                                                active={pathname === href}
                                                                onNavigate={onNavigate}
                                                            >
                                                                {entry.title}
                                                            </NavLink>
                                                        </li>
                                                    );
                                                })}
                                                {(category.groups ?? []).map((group) => (
                                                    <li key={group.slug}>
                                                        <SidebarGroup
                                                            categorySlug={category.slug}
                                                            group={group}
                                                            expanded={
                                                                isFiltering ||
                                                                expanded.has(groupKey(category.slug, group.slug))
                                                            }
                                                            pathname={pathname}
                                                            onToggle={() =>
                                                                toggleExpanded(groupKey(category.slug, group.slug))
                                                            }
                                                            onNavigate={onNavigate}
                                                        />
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : null}
                                    </div>
                                );
                            })}
                        </div>
                    );
                })}
            </div>
        </nav>
    );
});

const SidebarGroup = memo(function SidebarGroup({
    categorySlug,
    group,
    expanded,
    pathname,
    onToggle,
    onNavigate,
}: {
    categorySlug: string;
    group: CatalogNavGroup;
    expanded: boolean;
    pathname: string;
    onToggle: () => void;
    onNavigate?: () => void;
}) {
    return (
        <div>
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={expanded}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-second"
            >
                <span className="truncate">{group.label}</span>
                <ChevronRightIcon
                    className={classNames('size-3 shrink-0 transition-transform', {
                        'rotate-90': expanded,
                    })}
                    aria-hidden
                />
            </button>
            {expanded ? (
                <ul className="mt-0.5 flex flex-col gap-0.5">
                    {group.entries.map((entry) => {
                        const href = `/${categorySlug}/${entry.slug}`;
                        return (
                            <li key={entry.slug}>
                                <NavLink href={href} active={pathname === href} onNavigate={onNavigate} nested>
                                    {entry.title}
                                </NavLink>
                            </li>
                        );
                    })}
                </ul>
            ) : null}
        </div>
    );
});

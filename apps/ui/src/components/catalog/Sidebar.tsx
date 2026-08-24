'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { ChevronRightIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { memo, useEffect, useMemo, useRef, useState } from 'react';

import type { CatalogNavCategory } from '#/catalog/types.js';
import { Link } from '#/esm/Link.js';
import { usePathname } from '#/esm/navigation.js';

interface NavLinkProps {
    href: string;
    active: boolean;
    children: string;
    onNavigate?: () => void;
}

const NavLink = memo(function NavLink({ href, active, children, onNavigate }: NavLinkProps) {
    return (
        <Link
            href={href}
            onClick={onNavigate}
            className={classNames(
                'block truncate rounded-lg px-3 py-1.5 text-sm transition-colors',
                active ? 'bg-lightBg font-medium text-fireflyBrand' : 'text-second hover:text-main',
            )}
        >
            {children}
        </Link>
    );
});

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
    const [query, setQuery] = useState('');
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
    const [expanded, setExpanded] = useState<Set<string>>(
        () => new Set(activeCategorySlug ? [activeCategorySlug] : []),
    );

    // Sidebar lives in the root layout and stays mounted across client-side
    // navigations, so the initializer above only runs once. Re-expand on every
    // pathname change too, or navigating into a category that was never
    // expanded (e.g. via a footer prev/next link) hides the active entry.
    useEffect(() => {
        if (!activeCategorySlug) return;
        setExpanded((prev) => (prev.has(activeCategorySlug) ? prev : new Set(prev).add(activeCategorySlug)));
    }, [activeCategorySlug]);

    const normalizedQuery = query.trim().toLowerCase();
    const isFiltering = normalizedQuery.length > 0;
    const visibleCategories = useMemo(() => {
        if (!isFiltering) return catalogNav;
        return catalogNav
            .map((category) => ({
                ...category,
                entries: category.entries.filter((entry) => entry.title.toLowerCase().includes(normalizedQuery)),
            }))
            .filter((category) => category.entries.length > 0);
    }, [catalogNav, isFiltering, normalizedQuery]);

    const toggleCategory = (slug: string) => {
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
                    <MagnifyingGlassIcon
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
                        className="w-full rounded-lg border border-line bg-thirdMain py-1.5 pl-8 pr-3 text-sm text-main placeholder:text-third focus:border-fireflyBrand focus:outline-none"
                    />
                </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
                <ul className="mb-6">
                    <li>
                        <NavLink href="/colors" active={pathname === '/colors'} onNavigate={onNavigate}>
                            Colors
                        </NavLink>
                    </li>
                </ul>
                {visibleCategories.length === 0 ? (
                    <p className="px-3 text-sm text-third">No components match &quot;{query}&quot;.</p>
                ) : null}
                {visibleCategories.map((category) => {
                    const isOpen = isFiltering || expanded.has(category.slug);
                    return (
                        <div key={category.slug} className="mb-1">
                            <button
                                type="button"
                                onClick={() => toggleCategory(category.slug)}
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
                                                <NavLink href={href} active={pathname === href} onNavigate={onNavigate}>
                                                    {entry.title}
                                                </NavLink>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : null}
                        </div>
                    );
                })}
            </div>
        </nav>
    );
});

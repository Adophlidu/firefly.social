'use client';

import { classNames } from '@dimensiondev/utils';
import { memo } from 'react';

import { CATALOG } from '#/catalog/registry.js';
import { Link } from '#/esm/Link.js';
import { usePathname } from '#/esm/navigation.js';

interface NavLinkProps {
    href: string;
    active: boolean;
    children: string;
}

const NavLink = memo(function NavLink({ href, active, children }: NavLinkProps) {
    return (
        <Link
            href={href}
            className={classNames(
                'block rounded-lg px-3 py-1.5 text-sm transition-colors',
                active ? 'bg-lightBg font-medium text-fireflyBrand' : 'text-second hover:text-main',
            )}
        >
            {children}
        </Link>
    );
});

export const Sidebar = memo(function Sidebar() {
    const pathname = usePathname();

    return (
        <nav
            aria-label="Catalog"
            className="hidden w-60 shrink-0 overflow-y-auto border-r border-line px-4 py-8 md:block"
        >
            <ul className="mb-6">
                <li>
                    <NavLink href="/colors" active={pathname === '/colors'}>
                        Colors
                    </NavLink>
                </li>
            </ul>
            {CATALOG.map((category) => (
                <div key={category.slug} className="mb-6">
                    <p className="px-3 text-xs font-semibold uppercase tracking-wide text-third">{category.label}</p>
                    <ul className="mt-2 flex flex-col gap-0.5">
                        {category.entries.map((entry) => {
                            const href = `/${category.slug}/${entry.slug}`;
                            return (
                                <li key={entry.slug}>
                                    <NavLink href={href} active={pathname === href}>
                                        {entry.title}
                                    </NavLink>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            ))}
        </nav>
    );
});

import type { ReactNode } from 'react';

export interface CatalogExample {
    /** Card header. Omit for a single-example entry — no header is shown. */
    label?: string;
    description?: string;
    render: ReactNode;
    /** Copy-pasteable snippet shown in this example's Usage block. */
    usage: string;
}

export interface CatalogEntry {
    /** Unique within its category — used as the `[component]` route segment. */
    slug: string;
    title: string;
    description: string;
    examples: CatalogExample[];
    /** True for style-reference entries that aren't live @dimensiondev/ui exports. */
    referenceOnly?: boolean;
}

/** Nested second-level list under a category (e.g. product-specific Models). */
export interface CatalogGroup {
    slug: string;
    label: string;
    entries: CatalogEntry[];
}

export interface CatalogCategory {
    /** Unique across the catalog — used as the `[category]` route segment. */
    slug: string;
    label: string;
    description: string;
    /** Shared primitives for this category. */
    entries: CatalogEntry[];
    /** Optional nested lists — implementations, not public primitives. */
    groups?: CatalogGroup[];
}

/** Serializable nav slice — safe to pass from the server layout into client Sidebar. */
export interface CatalogNavEntry {
    slug: string;
    title: string;
}

export interface CatalogNavGroup {
    slug: string;
    label: string;
    entries: CatalogNavEntry[];
}

export interface CatalogNavCategory {
    slug: string;
    label: string;
    entries: CatalogNavEntry[];
    groups?: CatalogNavGroup[];
}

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

export interface CatalogCategory {
    /** Unique across the catalog — used as the `[category]` route segment. */
    slug: string;
    label: string;
    description: string;
    entries: CatalogEntry[];
}

/** Serializable nav slice — safe to pass from the server layout into client Sidebar. */
export interface CatalogNavEntry {
    slug: string;
    title: string;
}

export interface CatalogNavCategory {
    slug: string;
    label: string;
    entries: CatalogNavEntry[];
}

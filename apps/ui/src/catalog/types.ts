import type { ReactNode } from 'react';

export interface CatalogEntry {
    /** Unique within its category — used as the `[component]` route segment. */
    slug: string;
    title: string;
    description: string;
    render: ReactNode;
    /** Copy-pasteable snippet shown in the Usage block. */
    usage: string;
}

export interface CatalogCategory {
    /** Unique across the catalog — used as the `[category]` route segment. */
    slug: string;
    label: string;
    description: string;
    entries: CatalogEntry[];
}

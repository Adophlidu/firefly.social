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

/**
 * Top-level split shown as a heading in the nav.
 * - `design`: design tokens and visual language (colors, …) — not live component exports.
 * - `foundation`: app-agnostic primitives (buttons, overlays, feedback, …).
 * - `product`: components organised by business domain (chat, prediction, …).
 */
export type CatalogSection = 'design' | 'foundation' | 'product';

/** Nav section order + headings. Pure data — safe to import into client components. */
export const CATALOG_SECTIONS: ReadonlyArray<{ id: CatalogSection; label: string; description: string }> = [
    { id: 'design', label: 'Design', description: 'Design tokens and visual language.' },
    { id: 'foundation', label: 'Foundation', description: 'App-agnostic primitives — safe to use anywhere.' },
    { id: 'product', label: 'Product', description: 'Components organised by business domain.' },
];

export interface CatalogCategory {
    /** Unique across the catalog — used as the `[category]` route segment. */
    slug: string;
    section: CatalogSection;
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
    section: CatalogSection;
    label: string;
    entries: CatalogNavEntry[];
    groups?: CatalogNavGroup[];
}

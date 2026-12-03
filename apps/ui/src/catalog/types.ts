import type { ReactNode } from 'react';

/**
 * A usage snippet taken from a demo file under `src/components/catalog/` at build time, so it
 * cannot drift from the example rendered beside it. Build one with `usageFromDemo`.
 */
export interface DemoUsage {
    /** Path under `src/components/catalog/`, e.g. `foundation/form-controls/FieldDemo.tsx`. */
    file: string;
    /** Exported demo components to show. Same-file helpers they use come along; unrelated code does not. */
    exports: string[];
}

/** Show the source of one or more demo components as the usage snippet (see `DemoUsage`). */
export function usageFromDemo(file: string, ...exports: string[]): DemoUsage {
    return { file, exports };
}

interface CatalogExample {
    /** Card header. Omit for a single-example entry — no header is shown. */
    label?: string;
    description?: string;
    render: ReactNode;
    /**
     * Copy-pasteable snippet shown in this example's Usage block: a literal string, or
     * `usageFromDemo(...)` to take it from the demo's own source.
     */
    usage: string | DemoUsage;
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
interface CatalogNavEntry {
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

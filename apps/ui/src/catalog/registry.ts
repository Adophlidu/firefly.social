import { buttonsCategory } from '#/catalog/entries/buttons.js';
import { chatCategory } from '#/catalog/entries/chat.js';
import { dataDisplayCategory } from '#/catalog/entries/data-display.js';
import { feedbackCategory } from '#/catalog/entries/feedback.js';
import { formControlsCategory } from '#/catalog/entries/form-controls.js';
import { layoutCategory } from '#/catalog/entries/layout.js';
import { listsCategory } from '#/catalog/entries/lists.js';
import { markdownCategory } from '#/catalog/entries/markdown.js';
import { mediaIconsCategory } from '#/catalog/entries/media-icons.js';
import { navigationCategory } from '#/catalog/entries/navigation.js';
import { overlaysCategory } from '#/catalog/entries/overlays.js';
import { predictionSportsCategory } from '#/catalog/entries/prediction-sports.js';
import type { CatalogCategory, CatalogEntry, CatalogNavCategory } from '#/catalog/types.js';

export const CATALOG: CatalogCategory[] = [
    buttonsCategory,
    overlaysCategory,
    feedbackCategory,
    mediaIconsCategory,
    chatCategory,
    markdownCategory,
    formControlsCategory,
    dataDisplayCategory,
    predictionSportsCategory,
    navigationCategory,
    listsCategory,
    layoutCategory,
];

export interface FlatCatalogEntry extends CatalogEntry {
    category: string;
    categoryLabel: string;
}

export const FLAT_CATALOG: FlatCatalogEntry[] = CATALOG.flatMap((category) =>
    category.entries.map((entry) => ({ ...entry, category: category.slug, categoryLabel: category.label })),
);

export function getCategory(categorySlug: string): CatalogCategory | undefined {
    return CATALOG.find((category) => category.slug === categorySlug);
}

export function getCatalogNav(): CatalogNavCategory[] {
    return CATALOG.map((category) => ({
        slug: category.slug,
        label: category.label,
        entries: category.entries.map((entry) => ({ slug: entry.slug, title: entry.title })),
    }));
}

export function getEntry(categorySlug: string, entrySlug: string): CatalogEntry | undefined {
    return getCategory(categorySlug)?.entries.find((entry) => entry.slug === entrySlug);
}

export interface AdjacentEntries {
    prev: FlatCatalogEntry | null;
    next: FlatCatalogEntry | null;
}

export function getAdjacentEntries(categorySlug: string, entrySlug: string): AdjacentEntries {
    const index = FLAT_CATALOG.findIndex((entry) => entry.category === categorySlug && entry.slug === entrySlug);
    if (index === -1) return { prev: null, next: null };
    return {
        prev: index > 0 ? FLAT_CATALOG[index - 1] : null,
        next: index < FLAT_CATALOG.length - 1 ? FLAT_CATALOG[index + 1] : null,
    };
}

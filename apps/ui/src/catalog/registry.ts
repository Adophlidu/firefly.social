import { buttonsCategory } from '#/catalog/entries/foundation/buttons.js';
import { dataDisplayCategory } from '#/catalog/entries/foundation/data-display.js';
import { feedbackCategory } from '#/catalog/entries/foundation/feedback.js';
import { formControlsCategory } from '#/catalog/entries/foundation/form-controls.js';
import { layoutCategory } from '#/catalog/entries/foundation/layout.js';
import { listsCategory } from '#/catalog/entries/foundation/lists.js';
import { markdownCategory } from '#/catalog/entries/foundation/markdown.js';
import { markupCategory } from '#/catalog/entries/foundation/markup.js';
import { mediaIconsCategory } from '#/catalog/entries/foundation/media-icons.js';
import { navigationCategory } from '#/catalog/entries/foundation/navigation.js';
import { overlaysCategory } from '#/catalog/entries/foundation/overlays.js';
import { articleCategory } from '#/catalog/entries/product/article.js';
import { calendarCategory } from '#/catalog/entries/product/calendar.js';
import { chatCategory } from '#/catalog/entries/product/chat.js';
import { clientToolsCategory } from '#/catalog/entries/product/client-tools.js';
import { openUiCategory } from '#/catalog/entries/product/openui.js';
import { perpsCategory } from '#/catalog/entries/product/perps.js';
import { postLinksCategory } from '#/catalog/entries/product/post-links.js';
import { predictionCategory } from '#/catalog/entries/product/prediction.js';
import { seasonalCategory } from '#/catalog/entries/product/seasonal.js';
import { signedOutCategory } from '#/catalog/entries/product/signed-out.js';
import { snapshotCategory } from '#/catalog/entries/product/snapshot.js';
import { sportsCategory } from '#/catalog/entries/product/sports.js';
import { tokenCategory } from '#/catalog/entries/product/token.js';
import type { CatalogCategory, CatalogEntry, CatalogNavCategory, CatalogSection } from '#/catalog/types.js';

export { CATALOG_SECTIONS } from '#/catalog/types.js';

export const CATALOG: CatalogCategory[] = [
    // Foundation
    buttonsCategory,
    overlaysCategory,
    feedbackCategory,
    mediaIconsCategory,
    formControlsCategory,
    dataDisplayCategory,
    navigationCategory,
    listsCategory,
    layoutCategory,
    markdownCategory,
    markupCategory,
    // Product
    chatCategory,
    clientToolsCategory,
    openUiCategory,
    articleCategory,
    postLinksCategory,
    predictionCategory,
    sportsCategory,
    snapshotCategory,
    perpsCategory,
    tokenCategory,
    calendarCategory,
    signedOutCategory,
    seasonalCategory,
];

export function getCategoriesBySection(section: CatalogSection): CatalogCategory[] {
    return CATALOG.filter((category) => category.section === section);
}

export interface FlatCatalogEntry extends CatalogEntry {
    category: string;
    categoryLabel: string;
    groupSlug?: string;
    groupLabel?: string;
}

export const FLAT_CATALOG: FlatCatalogEntry[] = CATALOG.flatMap((category) => [
    ...category.entries.map((entry) => ({
        ...entry,
        category: category.slug,
        categoryLabel: category.label,
    })),
    ...(category.groups ?? []).flatMap((group) =>
        group.entries.map((entry) => ({
            ...entry,
            category: category.slug,
            categoryLabel: category.label,
            groupSlug: group.slug,
            groupLabel: group.label,
        })),
    ),
]);

export function getCategory(categorySlug: string): CatalogCategory | undefined {
    return CATALOG.find((category) => category.slug === categorySlug);
}

export function countCategoryEntries(category: CatalogCategory): number {
    return category.entries.length + (category.groups?.reduce((sum, group) => sum + group.entries.length, 0) ?? 0);
}

export function getCatalogNav(): CatalogNavCategory[] {
    return CATALOG.map((category) => ({
        slug: category.slug,
        section: category.section,
        label: category.label,
        entries: category.entries.map((entry) => ({ slug: entry.slug, title: entry.title })),
        groups: category.groups?.map((group) => ({
            slug: group.slug,
            label: group.label,
            entries: group.entries.map((entry) => ({ slug: entry.slug, title: entry.title })),
        })),
    }));
}

export function getEntry(categorySlug: string, entrySlug: string): CatalogEntry | undefined {
    const category = getCategory(categorySlug);
    if (!category) return undefined;
    return (
        category.entries.find((entry) => entry.slug === entrySlug) ??
        category.groups?.flatMap((group) => group.entries).find((entry) => entry.slug === entrySlug)
    );
}

export function getFlatEntry(categorySlug: string, entrySlug: string): FlatCatalogEntry | undefined {
    return FLAT_CATALOG.find((entry) => entry.category === categorySlug && entry.slug === entrySlug);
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

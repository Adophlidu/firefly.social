/**
 * Two-level nav for the "Design" section: sub-category → pages.
 *
 * These pages are bespoke routes under `app/` (not `CATALOG` registry entries),
 * so their grouping lives here as pure data — imported by both the server home
 * page and the client Sidebar, which would otherwise duplicate the list.
 */

interface DesignNavEntry {
    /** Unique within its group — used for React keys and filter matching. */
    slug: string;
    title: string;
    /** Flat top-level route, e.g. `/colors`. */
    href: string;
    description: string;
}

export interface DesignNavGroup {
    /** Unique across the design nav — namespaced when used as an expand key. */
    slug: string;
    label: string;
    entries: DesignNavEntry[];
}

export const DESIGN_NAV: readonly DesignNavGroup[] = [
    {
        slug: 'guidelines',
        label: 'Guidelines',
        entries: [
            {
                slug: 'guideline-using-components',
                title: 'Using components',
                href: '/guidelines/using-components',
                description:
                    'Call sites use @dimensiondev/ui only: no hardcoded appearance, fix look in the component or token.',
            },
            {
                slug: 'guideline-tabs',
                title: 'Tabs',
                href: '/guidelines/tabs',
                description: 'Underline tabs, the segmented control and pills: which one, which tone, which size.',
            },
            {
                slug: 'guideline-loading',
                title: 'Loading',
                href: '/guidelines/loading',
                description: 'Spinner or skeleton, the spinner scale and the skeleton fill.',
            },
            {
                slug: 'guideline-button',
                title: 'Button',
                href: '/guidelines/button',
                description: 'ActionButton for every committing text button: variants, sizes by surface, width.',
            },
            {
                slug: 'guideline-skeleton',
                title: 'Skeleton',
                href: '/guidelines/skeleton',
                description:
                    'Building placeholders: one Skeleton per block, the shared fill, mirroring the real layout.',
            },
            {
                slug: 'guideline-badge',
                title: 'Badge',
                href: '/guidelines/badge',
                description: 'Small non-interactive labels and unread counts: tones, soft or solid, two sizes.',
            },
            {
                slug: 'guideline-snackbar',
                title: 'Snackbar',
                href: '/guidelines/snackbar',
                description: 'One neutral surface for every variant, the icon as the only signal, outline actions.',
            },
            {
                slug: 'guideline-empty-state',
                title: 'Empty state',
                href: '/guidelines/empty-state',
                description:
                    'NoResultsFallback for empty lists and panels: illustration or none, one message, one action.',
            },
            {
                slug: 'guideline-placeholders',
                title: 'Placeholders',
                href: '/guidelines/placeholders',
                description: 'Every picture the product shows when an image or a screen has nothing to display.',
            },
            {
                slug: 'guideline-icon-button',
                title: 'Icon button',
                href: '/guidelines/icon-button',
                description: 'Sizes, Firefly icons, required tooltips, hover backgrounds and shapes.',
            },
            {
                slug: 'guideline-menu',
                title: 'Menu',
                href: '/guidelines/menu',
                description: 'Action menus and dense list menus: MenuGroup, MenuButton, MenuListItem and selection.',
            },
            {
                slug: 'guideline-modal',
                title: 'Modal',
                href: '/guidelines/modal',
                description: 'The Modal shell, its styling slots, the title bar buttons and what stays custom.',
            },
        ],
    },
    {
        slug: 'color',
        label: 'Color',
        entries: [
            {
                slug: 'colors',
                title: 'Colors',
                href: '/colors',
                description: 'Theme tokens used across the Firefly product.',
            },
        ],
    },
    {
        slug: 'typography',
        label: 'Typography',
        entries: [
            {
                slug: 'typography',
                title: 'Typography',
                href: '/typography',
                description: 'In-product type scale, weights, and leading.',
            },
            {
                slug: 'fonts',
                title: 'Fonts',
                href: '/fonts',
                description: 'Typefaces bundled for Open Graph / share-image rendering.',
            },
        ],
    },
    {
        slug: 'layout',
        label: 'Layout',
        entries: [
            {
                slug: 'spacing',
                title: 'Spacing',
                href: '/spacing',
                description: 'Tailwind spacing scale plus safe-area utilities.',
            },
            {
                slug: 'breakpoints',
                title: 'Breakpoints',
                href: '/breakpoints',
                description: 'The three custom screen widths and the md phone/desktop line.',
            },
        ],
    },
    {
        slug: 'depth',
        label: 'Depth',
        entries: [
            {
                slug: 'elevation',
                title: 'Elevation',
                href: '/elevation',
                description: 'Every named box-shadow, grouped by intent.',
            },
            {
                slug: 'layering',
                title: 'Layering',
                href: '/layering',
                description: 'The named z-index steps and their stacking order.',
            },
        ],
    },
    {
        slug: 'iconography',
        label: 'Iconography',
        entries: [
            {
                slug: 'iconography',
                title: 'Iconography',
                href: '/iconography',
                description: 'Firefly icon guidelines: grid, sizes, construction and styles.',
            },
            {
                slug: 'icons',
                title: 'Icons',
                href: '/icons',
                description: 'Every glyph in @dimensiondev/icons, outline and filled.',
            },
            {
                slug: 'illustration',
                title: 'Illustration',
                href: '/illustration',
                description: 'Placeholder illustration guidelines: kinds, canvas, keylines, line and tones.',
            },
        ],
    },
];

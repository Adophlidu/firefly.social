import type { CatalogCategory } from '#/catalog/types.js';

export const snapCategory: CatalogCategory = {
    slug: 'snap',
    section: 'product',
    label: 'Snap',
    description: 'Farcaster Snap widgets. No shared components have landed here yet — this section is a placeholder.',
    entries: [
        {
            slug: 'overview',
            title: 'Overview',
            referenceOnly: true,
            description:
                'Presentational components for the Farcaster Snap surface will be catalogued here as they are extracted into @dimensiondev/ui. Nothing to show yet.',
            examples: [
                {
                    render: (
                        <p className="text-sm text-second">
                            No Snap components have been extracted into{' '}
                            <span className="text-main">@dimensiondev/ui</span> yet. New Snap primitives will appear
                            under this section.
                        </p>
                    ),
                    usage: `// Snap components will be added here as they are extracted.`,
                },
            ],
        },
    ],
};

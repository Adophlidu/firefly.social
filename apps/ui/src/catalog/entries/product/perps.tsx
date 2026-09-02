import '@dimensiondev/ui/Tooltip.css';

import { PerpsFavoriteButton } from '@dimensiondev/ui/PerpsFavoriteButton';
import { PerpsMetric } from '@dimensiondev/ui/PerpsMetric';

import type { CatalogCategory } from '#/catalog/types.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

export const perpsCategory: CatalogCategory = {
    slug: 'perps',
    section: 'product',
    label: 'Perps',
    description: 'Perpetual-futures widgets — market-header metrics and the favorite toggle.',
    entries: [
        {
            slug: 'perps-metric',
            title: 'Perps Metric',
            description:
                'Live @dimensiondev/ui/PerpsMetric — a label/value pair used in the perps market header; an optional description renders as a click-to-toggle tooltip.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="plain">
                                <PerpsMetric label="24h Volume" value="$1.2M" />
                            </Swatch>
                            <Swatch label="with description (click the label)">
                                <PerpsMetric
                                    label="Funding"
                                    value="0.0021%"
                                    helpLabel="What is funding?"
                                    description="Funding is paid periodically between long and short positions."
                                />
                            </Swatch>
                        </>
                    ),
                    usage: `import { PerpsMetric } from '@dimensiondev/ui/PerpsMetric';

<PerpsMetric label="24h Volume" value="$1.2M" />
<PerpsMetric label="Funding" value="0.0021%" helpLabel="What is funding?" description="..." />`,
                },
            ],
        },
        {
            slug: 'perps-favorite-button',
            title: 'Perps Favorite Button',
            description:
                'Live @dimensiondev/ui/PerpsFavoriteButton — a star toggle used to favorite a perps market. label is a required aria-label prop.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="favorited">
                                <PerpsFavoriteButton favorite label="Remove from favorites" className="size-5" />
                            </Swatch>
                            <Swatch label="not favorited">
                                <PerpsFavoriteButton favorite={false} label="Add to favorites" className="size-5" />
                            </Swatch>
                        </>
                    ),
                    usage: `import { PerpsFavoriteButton } from '@dimensiondev/ui/PerpsFavoriteButton';

<PerpsFavoriteButton favorite={isFavorite} label="Toggle favorite" onClick={toggle} />`,
                },
            ],
        },
    ],
};

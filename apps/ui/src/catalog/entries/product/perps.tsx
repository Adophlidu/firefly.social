import '@dimensiondev/ui/Tooltip.css';

import { PerpsMetric } from '@dimensiondev/ui/PerpsMetric';
import { PerpsPinButton } from '@dimensiondev/ui/PerpsPinButton';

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
            slug: 'perps-pin-button',
            title: 'Perps Pin Button',
            description:
                'Live @dimensiondev/ui/PerpsPinButton — a pin toggle that pins a perps market to the top of the market list. Pinned markets show a filled pin that previews unpin on hover. label is a required aria-label prop.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="pinned">
                                <PerpsPinButton pinned label="Unpin market" className="size-5" />
                            </Swatch>
                            <Swatch label="not pinned">
                                <PerpsPinButton pinned={false} label="Pin market" className="size-5" />
                            </Swatch>
                            <Swatch label="star (favorited)">
                                <PerpsPinButton
                                    variant="star"
                                    pinned
                                    label="Remove from favorites"
                                    className="size-5"
                                />
                            </Swatch>
                            <Swatch label="star (not favorited)">
                                <PerpsPinButton
                                    variant="star"
                                    pinned={false}
                                    label="Add to favorites"
                                    className="size-5"
                                />
                            </Swatch>
                        </>
                    ),
                    usage: `import { PerpsPinButton } from '@dimensiondev/ui/PerpsPinButton';

<PerpsPinButton pinned={isPinned} label={isPinned ? 'Unpin market' : 'Pin market'} onClick={toggle} />
<PerpsPinButton variant="star" pinned={isFavorite} label={isFavorite ? 'Remove favorite' : 'Favorite'} onClick={toggle} />`,
                },
            ],
        },
    ],
};

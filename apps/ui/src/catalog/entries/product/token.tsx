import { TokenRiskCard } from '@dimensiondev/ui/TokenRiskCard';

import type { CatalogCategory } from '#/catalog/types.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';

const ATTENTION_ITEMS = [
    {
        title: 'Mint function',
        description:
            'The contract may contain additional issuance functions, which could maybe generate a large number of tokens, resulting in significant fluctuations in token prices. It is recommended to confirm with the project team whether it complies with the token issuance instructions.',
    },
    {
        title: 'Owner can change balance',
        description:
            'The contract owner has the authority to modify the balance of tokens at other addresses, which may result in a loss of assets.',
    },
];

const RISKY_ITEMS = [
    {
        title: 'Honeypot',
        description: 'This token cannot be sold after it is bought.',
    },
    { title: 'Blacklist function' },
];

export const tokenCategory: CatalogCategory = {
    slug: 'token',
    section: 'product',
    label: 'Token',
    description: 'Token profile widgets — security findings shown in the token hover card.',
    entries: [
        {
            slug: 'token-risk-card',
            title: 'Token Risk Card',
            description:
                'Live @dimensiondev/ui/TokenRiskCard — GoPlus security findings as an accordion list: one row per finding, titled in the tone colour; click a row to expand its description (one open at a time). A finding without a description is a plain row. apps/web maps SecurityMessage levels to tones in components/TokenProfile/RiskCard.tsx.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="warn">
                                <TokenRiskCard tone="warn" items={ATTENTION_ITEMS} />
                            </Swatch>
                            <Swatch label="danger · row without description">
                                <TokenRiskCard tone="danger" items={RISKY_ITEMS} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { TokenRiskCard } from '@dimensiondev/ui/TokenRiskCard';

<TokenRiskCard
  tone="warn" // 'danger' | 'warn' | 'success' | 'neutral'
  items={[{ title: 'Mint function', description: '...' }]}
/>`,
                },
            ],
        },
    ],
};

import { DefiUnitedTier } from '@dimensiondev/enums';
import { Code } from '@dimensiondev/ui/Code';
import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';
import { Section } from '@dimensiondev/ui/Section';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { Time } from '@dimensiondev/ui/Time';

import type { CatalogCategory } from '#/catalog/types.js';
import { VerifyIcon } from '#/components/catalog/real-icons.js';
import {
    SnapshotApprovalChoicesDemo,
    SnapshotQuadraticChoicesDemo,
    SnapshotRankChoicesDemo,
    SnapshotSingleChoicesDemo,
} from '#/components/catalog/SnapshotChoicesDemo.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export const dataDisplayCategory: CatalogCategory = {
    slug: 'data-display',
    label: 'Data Display',
    description: 'Token values, prices, timestamps, and badges.',
    entries: [
        {
            slug: 'token-value',
            title: 'Token Value',
            description:
                'Static style reference only. strong.text-2xl.font-bold amount, TokenIcon, and a text-gray-500 USD estimate.',
            render: (
                <div className="flex flex-col items-center gap-1">
                    <div className="flex items-center gap-1">
                        <strong className="text-2xl font-bold">120.5</strong>
                        <span className="bg-secondary/30 size-6 rounded-full" aria-hidden />
                    </div>
                    <div className="text-sm text-gray-500">≈ $240.32</div>
                </div>
            ),
            usage: `<div className="flex items-center gap-1">
  <strong className="text-2xl font-bold">120.5</strong>
  <TokenIcon className="size-6" />
</div>
<div className="text-sm text-gray-500">≈ $240.32</div>`,
        },
        {
            slug: 'shrank-price',
            title: 'Shrank Price',
            description:
                'Live @dimensiondev/ui/ShrankPrice — renders a {n}-marked leading-zero count (e.g. "0.0{4}1234") with the count subscripted, for very small token prices. Passes through plain strings unchanged.',
            render: (
                <>
                    <Swatch label="shrunk">
                        <span className="text-2xl font-bold">
                            $<ShrankPrice shrank="0.0{4}1234" />
                        </span>
                    </Swatch>
                    <Swatch label="plain (no {n} marker)">
                        <span className="text-2xl font-bold">
                            $<ShrankPrice shrank="120.5" />
                        </span>
                    </Swatch>
                </>
            ),
            usage: `import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';

<ShrankPrice shrank="0.0{4}1234" />
<ShrankPrice shrank="120.5" />`,
        },
        {
            slug: 'code',
            title: 'Code',
            description: 'Live @dimensiondev/ui/Code component.',
            render: <Code>0x1a2b...9f3d</Code>,
            usage: `import { Code } from '@dimensiondev/ui/Code';

<Code>0x1a2b...9f3d</Code>`,
        },
        {
            slug: 'profile-verify-badge',
            title: 'Profile Verify Badge',
            description:
                'Static style reference only. verify.svg, colored per platform (text-[#FB3E5D] Lens / text-[#855DCD] Farcaster / text-twitterVerified).',
            render: (
                <>
                    <Swatch label="Lens">
                        <VerifyIcon className="size-4 text-[#FB3E5D]" />
                    </Swatch>
                    <Swatch label="Farcaster">
                        <VerifyIcon className="size-4 text-[#855DCD]" />
                    </Swatch>
                    <Swatch label="Twitter / X">
                        <VerifyIcon className="size-4 text-twitterVerified" />
                    </Swatch>
                </>
            ),
            usage: `<VerifyIcon className="size-4 text-[#FB3E5D]" /> {/* Lens */}
<VerifyIcon className="size-4 text-[#855DCD]" /> {/* Farcaster */}
<VerifyIcon className="size-4 text-twitterVerified" /> {/* Twitter / X */}`,
        },
        {
            slug: 'defiunited-badge',
            title: 'DeFiUnited Badge',
            description:
                'Live @dimensiondev/ui/DefiUnitedBadge — bronze/silver/gold badge with a tooltip, shown next to a profile. Hover to see the tooltip. Takes tooltipContent as a plain ReactNode prop; apps/web wraps this with a lingui-translated donation-amount message in components/DefiUnitedBadge/index.tsx.',
            render: (
                <>
                    <Swatch label="bronze">
                        <DefiUnitedBadge tier={DefiUnitedTier.Bronze} tooltipContent="DeFiUnited Supporter" />
                    </Swatch>
                    <Swatch label="silver">
                        <DefiUnitedBadge tier={DefiUnitedTier.Silver} tooltipContent="DeFiUnited Supporter" />
                    </Swatch>
                    <Swatch label="gold">
                        <DefiUnitedBadge tier={DefiUnitedTier.Gold} tooltipContent="Donated 120 ETH to DeFiUnited" />
                    </Swatch>
                </>
            ),
            usage: `import { DefiUnitedBadge } from '@dimensiondev/ui/DefiUnitedBadge';

<DefiUnitedBadge tier={DefiUnitedTier.Gold} tooltipContent="Donated 120 ETH to DeFiUnited" />`,
        },
        {
            slug: 'time',
            title: 'Time',
            description:
                'Live @dimensiondev/ui/Time — wraps a native <time> element, normalizing dateTime to an ISO string (falls back to String(dateTime) if invalid).',
            render: <Time dateTime="2026-03-01T12:00:00Z">Mar 1, 2026</Time>,
            usage: `import { Time } from '@dimensiondev/ui/Time';

<Time dateTime="2026-03-01T12:00:00Z">Mar 1, 2026</Time>`,
        },
        {
            slug: 'section',
            title: 'Section',
            description:
                'Live @dimensiondev/ui/Section — semantic <section> with an sr-only <h2> title by default (pass hiddenTitle={false} to show it).',
            render: (
                <>
                    <Swatch label="hiddenTitle (default)">
                        <Section title="Advertisement" className="rounded-2xl border border-line bg-bg p-4">
                            Advertisement content goes here.
                        </Section>
                    </Swatch>
                    <Swatch label="hiddenTitle={false}">
                        <Section
                            title="Suggested Follows"
                            hiddenTitle={false}
                            className="rounded-2xl border border-line bg-bg p-4"
                        >
                            List content goes here.
                        </Section>
                    </Swatch>
                </>
            ),
            usage: `import { Section } from '@dimensiondev/ui/Section';

<Section title="Advertisement">
  <Advertisement />
</Section>
<Section title="Suggested Follows" hiddenTitle={false}>
  <SuggestedFollows />
</Section>`,
        },
        {
            slug: 'snapshot-choices',
            title: 'Snapshot Choices',
            description:
                "Live @dimensiondev/ui/Snapshot{Single,Approval,Quadratic,Rank}Choices — voting-choice pickers for Snapshot proposals, always rendered on a white card regardless of theme (matches Snapshot's own branding). SnapshotRankChoices uses framer-motion for drag-to-reorder. Click / drag to interact.",
            render: (
                <>
                    <Swatch label="single">
                        <SnapshotSingleChoicesDemo />
                    </Swatch>
                    <Swatch label="approval (multi-select)">
                        <SnapshotApprovalChoicesDemo />
                    </Swatch>
                    <Swatch label="quadratic">
                        <SnapshotQuadraticChoicesDemo />
                    </Swatch>
                    <Swatch label="ranked (drag to reorder)">
                        <SnapshotRankChoicesDemo />
                    </Swatch>
                </>
            ),
            usage: `import { SnapshotSingleChoices } from '@dimensiondev/ui/SnapshotSingleChoices';
import { SnapshotApprovalChoices } from '@dimensiondev/ui/SnapshotApprovalChoices';
import { SnapshotQuadraticChoices } from '@dimensiondev/ui/SnapshotQuadraticChoices';
import { SnapshotRankChoices } from '@dimensiondev/ui/SnapshotRankChoices';

<SnapshotSingleChoices choices={choices} value={value} onChange={setValue} />
<SnapshotApprovalChoices choices={choices} value={values} onChange={setValues} />
<SnapshotQuadraticChoices choices={choices} value={quantities} onChange={setQuantities} />
<SnapshotRankChoices choices={choices} value={order} onChange={setOrder} />`,
        },
    ],
};

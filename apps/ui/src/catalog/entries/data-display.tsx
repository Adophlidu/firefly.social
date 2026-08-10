import { Code } from '@dimensiondev/ui/Code';
import { Section } from '@dimensiondev/ui/Section';
import { ShrankPrice } from '@dimensiondev/ui/ShrankPrice';
import { Time } from '@dimensiondev/ui/Time';

import type { CatalogCategory } from '#/catalog/types.js';
import { VerifyIcon } from '#/components/catalog/real-icons.js';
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
                'Static style reference only. bronze.svg / silver.svg / gold.svg, 15x15, shown next to a profile. (TimestampFormatter also exists in the codebase but stays in apps/web -- it depends on useLingui()/cookie-based locale resolution and a dayjs-twitter formatting chain, real coupling rather than a hook swappable for a prop.)',
            render: (
                <>
                    <Swatch label="bronze">
                        {/* eslint-disable-next-line @next/next/no-img-element -- real asset from packages/assets, no svgr loader in this app */}
                        <img
                            src="/ui/icons/defiunited/bronze.svg"
                            alt="Bronze DeFiUnited badge"
                            width={15}
                            height={15}
                        />
                    </Swatch>
                    <Swatch label="silver">
                        {/* eslint-disable-next-line @next/next/no-img-element -- real asset from packages/assets, no svgr loader in this app */}
                        <img
                            src="/ui/icons/defiunited/silver.svg"
                            alt="Silver DeFiUnited badge"
                            width={15}
                            height={15}
                        />
                    </Swatch>
                    <Swatch label="gold">
                        {/* eslint-disable-next-line @next/next/no-img-element -- real asset from packages/assets, no svgr loader in this app */}
                        <img src="/ui/icons/defiunited/gold.svg" alt="Gold DeFiUnited badge" width={15} height={15} />
                    </Swatch>
                </>
            ),
            usage: `<img src="/icons/defiunited/gold.svg" alt="Gold DeFiUnited badge" width={15} height={15} />`,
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
    ],
};

import { Code } from '@dimensiondev/ui/Code';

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
                'Static style reference only. bronze.svg / silver.svg / gold.svg, 15x15, shown next to a profile. (TimestampFormatter and ShrankPrice also exist in the codebase but have no visual style of their own — they render plain text that inherits whatever classes the caller applies, so there is nothing distinct to catalog for them.)',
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
    ],
};

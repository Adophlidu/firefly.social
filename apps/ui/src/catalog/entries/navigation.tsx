import { Indicator } from '@dimensiondev/ui/Indicator';

import type { CatalogCategory } from '#/catalog/types.js';

export const navigationCategory: CatalogCategory = {
    slug: 'navigation',
    label: 'Navigation',
    description: 'Tabs and inline links.',
    entries: [
        {
            slug: 'tabs-default',
            title: 'Tabs — Default',
            description:
                'Static style reference only. Active: border-farcasterPrimary text-main. Inactive: border-transparent text-third.',
            render: (
                <nav className="flex gap-4">
                    <span className="border-b-2 border-farcasterPrimary px-4 pb-2 font-bold text-main">Posts</span>
                    <span className="border-b-2 border-transparent px-4 pb-2 font-bold text-third">Replies</span>
                    <span className="border-b-2 border-transparent px-4 pb-2 font-bold text-third">Media</span>
                </nav>
            ),
            usage: `<nav className="flex gap-4">
  <button className="border-b-2 border-farcasterPrimary px-4 pb-2 font-bold text-main">Posts</button>
  <button className="border-b-2 border-transparent px-4 pb-2 font-bold text-third">Replies</button>
</nav>`,
        },
        {
            slug: 'tabs-solid',
            title: 'Tabs — Solid',
            description: 'Static style reference only. Active: bg-bg text-highlight. Inactive: text-second.',
            render: (
                <nav className="inline-flex gap-0 rounded-[4px] p-[6px] text-sm">
                    <span className="rounded-[4px] bg-bg px-3 py-1.5 text-highlight">Day</span>
                    <span className="px-3 py-1.5 text-second">Week</span>
                    <span className="px-3 py-1.5 text-second">Month</span>
                </nav>
            ),
            usage: `<nav className="inline-flex gap-0 rounded-[4px] p-[6px] text-sm">
  <button className="rounded-[4px] bg-bg px-3 py-1.5 text-highlight">Day</button>
  <button className="px-3 py-1.5 text-second">Week</button>
</nav>`,
        },
        {
            slug: 'tabs-subtle',
            title: 'Tabs — Subtle',
            description:
                'Static style reference only. Active: border-secondaryLine bg-bg text-main. Inactive: border-transparent text-third.',
            render: (
                <nav className="flex gap-2 text-sm">
                    <span className="rounded-full border border-secondaryLine bg-bg px-4 py-1.5 text-main">All</span>
                    <span className="rounded-full border border-transparent px-4 py-1.5 text-third">Following</span>
                    <span className="rounded-full border border-transparent px-4 py-1.5 text-third">Trending</span>
                </nav>
            ),
            usage: `<nav className="flex gap-2 text-sm">
  <button className="rounded-full border border-secondaryLine bg-bg px-4 py-1.5 text-main">All</button>
  <button className="rounded-full border border-transparent px-4 py-1.5 text-third">Following</button>
</nav>`,
        },
        {
            slug: 'tabs-main',
            title: 'Tabs — Main',
            description:
                'Static style reference only. Active: border-highlight text-highlight. Inactive: border-transparent text-third.',
            render: (
                <nav className="flex gap-6 text-base font-bold">
                    <span className="border-b-4 border-highlight pb-2 text-highlight">Home</span>
                    <span className="border-b-4 border-transparent pb-2 text-third">Explore</span>
                    <span className="border-b-4 border-transparent pb-2 text-third">Notifications</span>
                </nav>
            ),
            usage: `<nav className="flex gap-6 text-base font-bold">
  <button className="border-b-4 border-highlight pb-2 text-highlight">Home</button>
  <button className="border-b-4 border-transparent pb-2 text-third">Explore</button>
</nav>`,
        },
        {
            slug: 'footnote-link',
            title: 'Footnote Link',
            description:
                "Static style reference only. text-sm text-secondary hover:underline — shown under embedded content. (ElementAnchor is a behavior-only infinite-scroll sentinel with no visual style of its own, so it is out of scope for this catalog. SecondTabs/SolidTabs/NotFound/NotFoundView/ConditionalLink stay in apps/web too — they all hard-depend on the app Link component's trusted-URL/confirm-leaving-modal/internal-routing logic, real coupling rather than a hook swappable for a prop.)",
            render: <span className="text-sm text-secondary hover:underline">firefly.social</span>,
            usage: `<a href={url} className="text-sm text-secondary hover:underline">
  firefly.social
</a>`,
        },
        {
            slug: 'indicator',
            title: 'Indicator',
            description:
                'Live @dimensiondev/ui/Indicator — a pagination-dot bar used to page through embedded cards. bg-highlight when active, opacity-50 when not.',
            render: (
                <div className="flex">
                    <Indicator active />
                    <Indicator />
                    <Indicator />
                </div>
            ),
            usage: `import { Indicator } from '@dimensiondev/ui/Indicator';

<Indicator active />
<Indicator />`,
        },
    ],
};

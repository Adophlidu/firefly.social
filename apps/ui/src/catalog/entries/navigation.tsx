import { Indicator } from '@dimensiondev/ui/Indicator';

import type { CatalogCategory } from '#/catalog/types.js';
import { TabsDemo } from '#/components/catalog/TabsDemo.js';

export const navigationCategory: CatalogCategory = {
    slug: 'navigation',
    label: 'Navigation',
    description: 'Tabs and inline links.',
    entries: [
        {
            slug: 'tabs-default',
            title: 'Tabs — Default',
            description:
                'Live @dimensiondev/ui/Tabs variant="default" — scrollable with edge arrow buttons once content overflows. Active: border-farcasterPrimary text-main. Inactive: border-transparent text-third. Click a tab to switch.',
            render: <TabsDemo variant="default" />,
            usage: `import { Tab, Tabs } from '@dimensiondev/ui/Tabs';

const [value, setValue] = useState('posts');

<Tabs value={value} onChange={setValue} variant="default">
  <Tab value="posts">Posts</Tab>
  <Tab value="replies">Replies</Tab>
</Tabs>`,
        },
        {
            slug: 'tabs-solid',
            title: 'Tabs — Solid',
            description:
                'Live @dimensiondev/ui/Tabs variant="solid" — Active: bg-bg text-highlight. Inactive: text-second. Click a tab to switch.',
            render: <TabsDemo variant="solid" />,
            usage: `import { Tab, Tabs } from '@dimensiondev/ui/Tabs';

<Tabs value={value} onChange={setValue} variant="solid">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
        },
        {
            slug: 'tabs-subtle',
            title: 'Tabs — Subtle',
            description:
                'Live @dimensiondev/ui/Tabs variant="subtle" — Active: border-secondaryLine bg-bg text-main. Inactive: border-transparent text-third. Click a tab to switch.',
            render: <TabsDemo variant="subtle" />,
            usage: `import { Tab, Tabs } from '@dimensiondev/ui/Tabs';

<Tabs value={value} onChange={setValue} variant="subtle">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
        },
        {
            slug: 'tabs-main',
            title: 'Tabs — Main',
            description:
                'Live @dimensiondev/ui/Tabs variant="main" — Active: border-highlight text-highlight. Inactive: border-transparent text-third. Click a tab to switch. (variant="second" also exists, matching the visual style of the app-specific, skipped SecondTabs.tsx.)',
            render: <TabsDemo variant="main" />,
            usage: `import { Tab, Tabs } from '@dimensiondev/ui/Tabs';

<Tabs value={value} onChange={setValue} variant="main">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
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

import { Indicator } from '@dimensiondev/ui/Indicator';

import type { CatalogCategory } from '#/catalog/types.js';
import { ConditionalLinkDemo } from '#/components/catalog/ConditionalLinkDemo.js';
import { SecondTabsDemo } from '#/components/catalog/SecondTabsDemo.js';
import { SolidTabsDemo } from '#/components/catalog/SolidTabsDemo.js';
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
                "Static style reference only. text-sm text-secondary hover:underline — shown under embedded content. (ElementAnchor is a behavior-only infinite-scroll sentinel with no visual style of its own, so it is out of scope for this catalog. NotFoundView and ProfileVerifyBadge stay in apps/web — real coupling beyond just Link: DefaultRightSidebar page layout / a data-fetching hook + Image. SolidSourceTabs also stays, since resolveSourceUIName labeling is inherently app-specific, but it's now built on the portable SolidTabs below.)",
            render: <span className="text-sm text-secondary hover:underline">firefly.social</span>,
            usage: `<a href={url} className="text-sm text-secondary hover:underline">
  firefly.social
</a>`,
        },
        {
            slug: 'second-tabs',
            title: 'Second Tabs',
            description:
                "Live @dimensiondev/ui/SecondTabs — a route-driven tab bar (each tab is a real link, current is supplied by the caller from router state, not internal state). Decoupled from the app's Link component via a required LinkComponent prop instead of hard-importing it; apps/web's wrapper injects its real Link (trusted-URL checks + confirm-leaving modal) with zero call-site changes. This demo uses a plain anchor stand-in, so clicking doesn't switch tabs — that requires real routing.",
            render: <SecondTabsDemo />,
            usage: `import { SecondTabs } from '@dimensiondev/ui/SecondTabs';
import { Link } from '#/components/Link.js';

<SecondTabs
  current={activeTab}
  items={[{ title: 'Posts', link: '/posts', value: 'posts' }]}
  LinkComponent={Link}
/>`,
        },
        {
            slug: 'solid-tabs',
            title: 'Solid Tabs',
            description:
                'Live @dimensiondev/ui/SolidTabs — same LinkComponent-injection pattern as SecondTabs, but also takes an onChange fired independently of navigation, so this demo is fully interactive. Click a pill to switch.',
            render: <SolidTabsDemo />,
            usage: `import { SolidTabs } from '@dimensiondev/ui/SolidTabs';
import { Link } from '#/components/Link.js';

<SolidTabs
  data={['Day', 'Week', 'Month']}
  isSelected={(v) => v === selected}
  itemRender={(v) => v}
  onChange={setSelected}
  link={(v) => \`/period/\${v}\`}
  LinkComponent={Link}
/>`,
        },
        {
            slug: 'conditional-link',
            title: 'Conditional Link',
            description:
                'Live @dimensiondev/ui/ConditionalLink — renders a link when href is set, a plain span otherwise. Same LinkComponent-injection decoupling.',
            render: <ConditionalLinkDemo />,
            usage: `import { ConditionalLink } from '@dimensiondev/ui/ConditionalLink';
import { Link } from '#/components/Link.js';

<ConditionalLink href={href} className="text-highlight underline" LinkComponent={Link}>
  {children}
</ConditionalLink>`,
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

import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';

import type { CatalogCategory } from '#/catalog/types.js';
import { AddressLinkDemo } from '#/components/catalog/foundation/navigation/AddressLinkDemo.js';
import { BaseMenuItemDemo } from '#/components/catalog/foundation/navigation/BaseMenuItemDemo.js';
import { ChannelTabsDemo } from '#/components/catalog/foundation/navigation/ChannelTabsDemo.js';
import { ConditionalLinkDemo } from '#/components/catalog/foundation/navigation/ConditionalLinkDemo.js';
import { ExternalLinkDemo } from '#/components/catalog/foundation/navigation/ExternalLinkDemo.js';
import { FootnoteLinkDemo } from '#/components/catalog/foundation/navigation/FootnoteLinkDemo.js';
import { MentionLinkDemo } from '#/components/catalog/foundation/navigation/MentionLinkDemo.js';
import { PureLinkDemo } from '#/components/catalog/foundation/navigation/PureLinkDemo.js';
import { SecondTabsDemo } from '#/components/catalog/foundation/navigation/SecondTabsDemo.js';
import { SidebarMenuDemo } from '#/components/catalog/foundation/navigation/SidebarMenuDemo.js';
import { SolidSourceTabsDemo } from '#/components/catalog/foundation/navigation/SolidSourceTabsDemo.js';
import { SolidTabsDemo } from '#/components/catalog/foundation/navigation/SolidTabsDemo.js';
import { SourceNavDemo } from '#/components/catalog/foundation/navigation/SourceNavDemo.js';
import { SourceTabsBarDemo } from '#/components/catalog/foundation/navigation/SourceTabsBarDemo.js';
import { TabBarDemo } from '#/components/catalog/foundation/navigation/TabBarDemo.js';
import { TabsDemo } from '#/components/catalog/foundation/navigation/TabsDemo.js';

export const navigationCategory: CatalogCategory = {
    slug: 'navigation',
    section: 'foundation',
    label: 'Navigation',
    description: 'Tabs and inline links.',
    entries: [
        {
            slug: 'tabs',
            title: 'Tabs',
            description:
                'Live @dimensiondev/ui/Tabs — a scrollable tab bar with edge arrow buttons once content overflows. 5 style variants share the same value/onChange API; pick the example matching your surface. Click a tab to switch.',
            examples: [
                {
                    label: 'Default',
                    description: 'Active: border-farcasterPrimary text-main. Inactive: border-transparent text-third.',
                    render: <TabsDemo variant="default" />,
                    usage: `import { Tab, Tabs } from '@dimensiondev/ui/Tabs';

const [value, setValue] = useState('posts');

<Tabs value={value} onChange={setValue} variant="default">
  <Tab value="posts">Posts</Tab>
  <Tab value="replies">Replies</Tab>
</Tabs>`,
                },
                {
                    label: 'Second',
                    description:
                        'Same active/inactive colors as Default, denser spacing — matches the app-specific SecondTabs.tsx use case.',
                    render: <TabsDemo variant="second" />,
                    usage: `<Tabs value={value} onChange={setValue} variant="second">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
                },
                {
                    label: 'Solid',
                    description: 'Active: bg-bg text-highlight. Inactive: text-second.',
                    render: <TabsDemo variant="solid" />,
                    usage: `<Tabs value={value} onChange={setValue} variant="solid">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
                },
                {
                    label: 'Subtle',
                    description:
                        'Active: border-secondaryLine bg-bg text-main. Inactive: border-transparent text-third.',
                    render: <TabsDemo variant="subtle" />,
                    usage: `<Tabs value={value} onChange={setValue} variant="subtle">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
                },
                {
                    label: 'Main',
                    description: 'Active: border-highlight text-highlight. Inactive: border-transparent text-third.',
                    render: <TabsDemo variant="main" />,
                    usage: `<Tabs value={value} onChange={setValue} variant="main">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
                },
            ],
        },
        {
            slug: 'tab-bar',
            title: 'Tab Bar',
            description:
                'Live @dimensiondev/ui/TabBar + TabBarList + TabBarItem — the tab strip on its own, with no panels: no ids, no aria-controls, no content component, for navigation bars whose "panel" is a route. Selected state is published as data-state="active" | "inactive", the same attribute Radix Tabs writes, so data-[state=active]:* class strings port over unchanged. Ships no variants and no copy — every class comes from the call site. Arrow Left/Right, Home and End move focus and select as they go (Radix\'s automatic activation); disabled items are skipped. When value matches no item the tablist itself becomes the tab stop and hands focus to the first enabled tab, so the strip is never keyboard-unreachable. as={Link} replaces asChild, putting role="tab" on the anchor — there disabled is published as aria-disabled, since the DOM attribute is button-only. Non-tab children inside the list, such as a trailing action link, are rendered untouched and stay out of the roving order.',
            examples: [
                {
                    label: 'Tabs only',
                    description: 'Click a tab, or focus one and use Arrow keys / Home / End.',
                    render: <TabBarDemo />,
                    usage: `import { TabBar, TabBarItem, TabBarList } from '@dimensiondev/ui/TabBar';

const [value, setValue] = useState('tokens');

<TabBar value={value} onValueChange={setValue} className="w-full">
  <TabBarList aria-label="Wallet sections" className="flex h-11 items-center gap-4 border-b">
    <TabBarItem value="tokens" className={TAB_CLASS_NAME}>Tokens</TabBarItem>
    <TabBarItem value="transactions" className={TAB_CLASS_NAME}>Transactions</TabBarItem>
    <TabBarItem value="activity" disabled className={TAB_CLASS_NAME}>Activity</TabBarItem>
  </TabBarList>
</TabBar>`,
                },
                {
                    label: 'Value matching no tab',
                    description:
                        'Nothing is selected, so no tab owns the tab stop. Tab into the strip: the tablist takes it and moves focus to the first enabled tab, which then selects itself.',
                    render: <TabBarDemo initialValue="none-of-them" />,
                    usage: `// value comes from the route, which the strip does not list
<TabBar value="/bet/history" onValueChange={setValue}>
  <TabBarList>{/* none of these match, so TabBarList gets tabIndex={0} */}</TabBarList>
</TabBar>`,
                },
                {
                    label: 'With a trailing non-tab child',
                    description: 'The trailing link is not a tab: it keeps its own tab stop and Arrow keys skip it.',
                    render: <TabBarDemo withTrailing />,
                    usage: `<TabBarList className="flex h-11 items-center gap-4 border-b">
  {tabs.map(({ path, label }) => (
    <TabBarItem as={Link} to={path} key={path} value={path} className={TAB_CLASS_NAME}>
      {label}
    </TabBarItem>
  ))}
  <Link to="/bet/history" className="ml-auto">
    <HistoryIcon />
  </Link>
</TabBarList>`,
                },
            ],
        },
        {
            slug: 'footnote-link',
            title: 'Footnote Link',
            description:
                'Live @dimensiondev/ui/FootnoteLink — a hostname-only link shown under embedded content (frame/snap cards). Renders null when the URL has no parseable hostname. Same LinkComponent-injection decoupling.',
            examples: [
                {
                    render: <FootnoteLinkDemo />,
                    usage: `import { FootnoteLink } from '@dimensiondev/ui/FootnoteLink';
import { Link } from '#/components/Link.js';

<FootnoteLink href="https://firefly.social" LinkComponent={Link} />`,
                },
            ],
        },
        {
            slug: 'external-link',
            title: 'External Link',
            description:
                'Live @dimensiondev/ui/ExternalLink — renders markup-embedded URLs as a truncated, styled link (falls back to plain text when the URL has no valid top-level domain). Same LinkComponent-injection decoupling; apps/web injects the business Link (trusted-URL checks + confirm-leaving modal). The trailing icon is caller-supplied via externalIcon so this package has no icon-library dependency.',
            examples: [
                {
                    render: <ExternalLinkDemo />,
                    usage: `import { ExternalLink } from '@dimensiondev/ui/ExternalLink';
import { ArrowUpRightIcon } from '@heroicons/react/24/outline';
import { Link } from '#/components/Link.js';

<ExternalLink
    title="https://firefly.social"
    externalIcon={<ArrowUpRightIcon aria-hidden className="ml-0.5 inline-block size-3 align-baseline" />}
    LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'second-tabs',
            title: 'Second Tabs',
            description:
                "Live @dimensiondev/ui/SecondTabs — a route-driven tab bar (each tab is a real link, current is supplied by the caller from router state, not internal state). Decoupled from the app's Link component via a required LinkComponent prop instead of hard-importing it; apps/web's wrapper injects its real Link (trusted-URL checks + confirm-leaving modal) with zero call-site changes. This demo uses a plain anchor stand-in, so clicking doesn't switch tabs — that requires real routing.",
            examples: [
                {
                    render: <SecondTabsDemo />,
                    usage: `import { SecondTabs } from '@dimensiondev/ui/SecondTabs';
import { Link } from '#/components/Link.js';

<SecondTabs
  current={activeTab}
  items={[{ title: 'Posts', link: '/posts', value: 'posts' }]}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'solid-tabs',
            title: 'Solid Tabs',
            description:
                'Live @dimensiondev/ui/SolidTabs — same LinkComponent-injection pattern as SecondTabs, but also takes an onChange fired independently of navigation, so this demo is fully interactive. Click a pill to switch.',
            examples: [
                {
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
            ],
        },
        {
            slug: 'conditional-link',
            title: 'Conditional Link',
            description:
                'Live @dimensiondev/ui/ConditionalLink — renders a link when href is set, a plain span otherwise. Same LinkComponent-injection decoupling.',
            examples: [
                {
                    render: <ConditionalLinkDemo />,
                    usage: `import { ConditionalLink } from '@dimensiondev/ui/ConditionalLink';
import { Link } from '#/components/Link.js';

<ConditionalLink href={href} className="text-highlight underline" LinkComponent={Link}>
  {children}
</ConditionalLink>`,
                },
            ],
        },
        {
            slug: 'pure-link',
            title: 'Pure Link',
            description:
                'Live @dimensiondev/ui/PureLink — a card-style external link preview (icon, title, description, domain), same LinkComponent-injection decoupling.',
            examples: [
                {
                    render: <PureLinkDemo />,
                    usage: `import { PureLink } from '@dimensiondev/ui/PureLink';
import { Link } from '#/components/Link.js';

<PureLink url="https://firefly.social" title="Firefly" description="..." LinkComponent={Link} />`,
                },
            ],
        },
        {
            slug: 'source-nav',
            title: 'Source Nav',
            description:
                'Live @dimensiondev/ui/SourceNav — a generic pill-style source switcher (e.g. platform tabs in search results). Same LinkComponent-injection decoupling. Click a pill to switch.',
            examples: [
                {
                    render: <SourceNavDemo />,
                    usage: `import { SourceNav } from '@dimensiondev/ui/SourceNav';
import { Link } from '#/components/Link.js';

<SourceNav
  source={source}
  sources={sources}
  urlResolver={(s) => resolveUrl(s)}
  nameResolver={(s) => s.label}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'channel-tabs',
            title: 'Channel Tabs',
            description:
                "Live @dimensiondev/ui/ChannelTabs — tab bar for a channel's Feed/Members/Followers sub-pages, hidden entirely when a source only has one tab. Tab labels are built in via <Trans>; urlResolver/LinkComponent are required props (real routing coupling). apps/web's wrapper injects the raw esm Link shim (not the business Link — this one never had trusted-URL coupling to begin with).",
            examples: [
                {
                    render: <ChannelTabsDemo />,
                    usage: `import { ChannelTabs } from '@dimensiondev/ui/ChannelTabs';
import { Link } from '#/esm/Link.js';

<ChannelTabs
  channelId={channelId}
  source={source}
  currentTab={currentTab}
  urlResolver={resolveChannelUrl}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'address-link',
            title: 'Address Link',
            description:
                'Live @dimensiondev/ui/AddressLink — a small explorer-link icon with a tooltip, shown next to wallet addresses. The tooltip text ("View on explorer") is built in via <Trans>; addressLink/LinkComponent are required props — apps/web computes the explorer URL via resolveNetworkProvider and injects the business Link (trusted-URL coupling). Hover to see the tooltip.',
            examples: [
                {
                    render: <AddressLinkDemo />,
                    usage: `import { AddressLink } from '@dimensiondev/ui/AddressLink';
import { Link } from '#/components/Link.js';

<AddressLink addressLink={explorerUrl} LinkComponent={Link} />`,
                },
            ],
        },
        {
            slug: 'source-tabs-bar',
            title: 'Source Tabs Bar',
            description:
                "Live @dimensiondev/ui/SourceTabsBar — the sticky nav shell used by token category tabs, compose-intent tabs, and explore's source tabs; isStickyOffset is a plain boolean prop (apps/web computes IS_APPLE && IS_SAFARI). Click a tab to switch.",
            examples: [
                {
                    render: <SourceTabsBarDemo />,
                    usage: `import { SourceTabsBar } from '@dimensiondev/ui/SourceTabsBar';

<SourceTabsBar isStickyOffset={IS_APPLE && IS_SAFARI}>
  <a href="/posts">Posts</a>
  <a href="/replies">Replies</a>
</SourceTabsBar>`,
                },
            ],
        },
        {
            slug: 'base-menu-item',
            title: 'Base Menu Item',
            description:
                'Live @dimensiondev/ui/BaseMenuItem — the sidebar nav row (icon + label, collapsed-state tooltip). Renders null when href is falsy. Same LinkComponent-injection decoupling.',
            examples: [
                {
                    render: <BaseMenuItemDemo />,
                    usage: `import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { Link } from '#/components/Link.js';

<BaseMenuItem
  href="/home"
  isSelected={isSelected}
  collapsed={collapsed}
  menuName={<Trans>Home</Trans>}
  icon={<HomeIcon width={20} height={20} />}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'sidebar-menu',
            title: 'Sidebar Menu',
            description:
                'A stack of @dimensiondev/ui/BaseMenuItem rows showing the pattern every sidebar entry follows: the active route shows the solid "selected" asset, every other row shows its @dimensiondev/ui/SidebarMenuIcon outline, and hovering a row plays that glyph\'s own one-shot motion (the bell rings, the gear turns a notch) on a shared duration and easing. BaseMenuItem drives the trigger. Click a row to move the active state.',
            examples: [
                {
                    render: <SidebarMenuDemo />,
                    usage: `import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { SidebarMenuIcon } from '@dimensiondev/ui/SidebarMenuIcon';
import HomeSelectedIcon from '@dimensiondev/assets/home.selected.svg';
import { Link } from '#/components/Link.js';

<BaseMenuItem
  href="/home"
  isSelected={isSelected}
  collapsed={collapsed}
  menuName={<Trans>Home</Trans>}
  icon={
    <span className="relative flex size-5 items-center justify-center">
      {isSelected ? <HomeSelectedIcon width={20} height={20} /> : <SidebarMenuIcon name="home" />}
    </span>
  }
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'mention-link',
            title: 'Mention Link',
            description:
                'Live @dimensiondev/ui/MentionLink — an inline @handle link used in post/bio markup rendering. Renders null when handle is empty. Same LinkComponent-injection decoupling.',
            examples: [
                {
                    render: <MentionLinkDemo />,
                    usage: `import { MentionLink } from '@dimensiondev/ui/MentionLink';
import { Link } from '#/components/Link.js';

<MentionLink handle={handle} displayHandle={displayHandle} href={profileUrl} LinkComponent={Link} />`,
                },
            ],
        },
        {
            slug: 'solid-source-tabs',
            title: 'Solid Source Tabs',
            description:
                'Live @dimensiondev/ui/SolidSourceTabs — a generic SolidTabs<T> composition for a fixed set of "sources" (e.g. bookmark platform tabs), deriving each link from the sources array. itemRender/LinkComponent are required props; apps/web supplies resolveSourceUIName (a lingui-baked lookup table) and its real Link. Click a tab to switch.',
            examples: [
                {
                    render: <SolidSourceTabsDemo />,
                    usage: `import { SolidSourceTabs } from '@dimensiondev/ui/SolidSourceTabs';
import { Link } from '#/components/Link.js';
import { resolveSourceUIName } from '#/helpers/resolveSourceName.js';

<SolidSourceTabs
  active={source}
  sources={BOOKMARK_SOURCES.map((s) => ({ source: s, link: resolveBookmarkUrl(s) }))}
  onChange={setSource}
  itemRender={resolveSourceUIName}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'timeline-title',
            title: 'Timeline Title',
            description:
                'Live @dimensiondev/ui/TimelineTitle — the 60px desktop title bar used on bookmarks, notifications, and similar timeline layouts. The root is max-md:hidden (no className prop), so production hides it on narrow viewports; this demo forces it visible so the catalog preview is usable at any width.',
            examples: [
                {
                    render: (
                        <div className="w-full overflow-hidden rounded-lg border border-secondaryLine max-md:[&>div]:flex">
                            <TimelineTitle title="Home" />
                        </div>
                    ),
                    usage: `import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';

<TimelineTitle title="Home" />`,
                },
            ],
        },
    ],
};

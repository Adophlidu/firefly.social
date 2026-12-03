import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';
import { TimelineTitle } from '@dimensiondev/ui/TimelineTitle';

import type { CatalogCategory } from '#/catalog/types.js';
import { AddressLinkDemo } from '#/components/catalog/foundation/navigation/AddressLinkDemo.js';
import { BaseMenuItemDemo } from '#/components/catalog/foundation/navigation/BaseMenuItemDemo.js';
import { ChannelTabsDemo } from '#/components/catalog/foundation/navigation/ChannelTabsDemo.js';
import { ConditionalLinkDemo } from '#/components/catalog/foundation/navigation/ConditionalLinkDemo.js';
import { DetailPageHeaderDemo } from '#/components/catalog/foundation/navigation/DetailPageHeaderDemo.js';
import { ExternalLinkDemo } from '#/components/catalog/foundation/navigation/ExternalLinkDemo.js';
import { FilterChipsDemo } from '#/components/catalog/foundation/navigation/FilterChipsDemo.js';
import { FootnoteLinkDemo } from '#/components/catalog/foundation/navigation/FootnoteLinkDemo.js';
import { MentionLinkDemo } from '#/components/catalog/foundation/navigation/MentionLinkDemo.js';
import { MobileTabBarDemo } from '#/components/catalog/foundation/navigation/MobileTabBarDemo.js';
import { PureLinkDemo } from '#/components/catalog/foundation/navigation/PureLinkDemo.js';
import { SidebarMenuDemo } from '#/components/catalog/foundation/navigation/SidebarMenuDemo.js';
import { SourceNavDemo } from '#/components/catalog/foundation/navigation/SourceNavDemo.js';
import { TabBarDemo } from '#/components/catalog/foundation/navigation/TabBarDemo.js';
import { TabsDemo } from '#/components/catalog/foundation/navigation/TabsDemo.js';
import { UnderlineTabsDemo } from '#/components/catalog/foundation/navigation/UnderlineTabsDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';
import { Link } from '#/esm/Link.js';

export const navigationCategory: CatalogCategory = {
    slug: 'navigation',
    section: 'foundation',
    label: 'Navigation',
    description: 'Page headers, tabs and inline links.',
    entries: [
        {
            slug: 'detail-page-header',
            title: 'Detail Page Header',
            description:
                'Live @dimensiondev/ui/DetailPageHeader — the sticky 60px header of every detail page (post, article, token, prediction event, profile, transaction). Back arrow and title on the left, icon actions on the right. The back arrow is BackButton (lg); actions are IconButton (md), text-main with no background until hover or press, when bg-lightBg appears. The app passes its own navigation through onBack, so the component stays router-free. bordered (default true) and sticky (default true) cover the variants: the profile header has no border and sits inside a sticky parent.',
            examples: [
                {
                    label: 'With actions',
                    description: 'Hover an action to see its background. Bookmark toggles its filled state.',
                    render: <DetailPageHeaderDemo title="Event detail" />,
                    usage: `import { DetailPageHeader } from '@dimensiondev/ui/DetailPageHeader';
import { IconButton } from '@dimensiondev/ui/IconButton';

const comeback = useComeBack();

<DetailPageHeader
  title={<Trans>Event detail</Trans>}
  onBack={comeback}
  actions={
    <>
      <IconButton icon={BookmarkIcon} label={t\`Bookmark\`} onClick={toggleBookmark} />
      <IconButton icon={ShareIcon} label={t\`Share\`} onClick={share} />
    </>
  }
/>`,
                },
                {
                    label: 'Title only',
                    render: <DetailPageHeaderDemo title="Details" withActions={false} />,
                    usage: `<DetailPageHeader title={<Trans>Details</Trans>} onBack={comeback} />`,
                },
                {
                    label: 'No border',
                    description:
                        'For headers sitting directly on tabs or a cover that draws its own edge, such as profile and post engagements.',
                    render: <DetailPageHeaderDemo title="Firefly" bordered={false} />,
                    usage: `<DetailPageHeader title={displayName} onBack={comeback} bordered={false} actions={actions} />`,
                },
                {
                    label: 'Long title',
                    description: 'The title truncates; the actions never shrink.',
                    render: (
                        <DetailPageHeaderDemo title="Will the Federal Reserve cut interest rates by 50 basis points at its December 2026 meeting?" />
                    ),
                    usage: `<DetailPageHeader title={event.title} onBack={comeback} actions={actions} />`,
                },
            ],
        },
        {
            slug: 'filter-chips',
            title: 'Filter Chips',
            description:
                'Live @dimensiondev/ui/FilterChips + FilterChip — toggle chips that narrow a list (search prediction status, bracket rounds). Selected: bg-highlight text-white; unselected: bg-thirdMain text-second. Not a tab strip: use aria-pressed (or aria-current on a link). Rules: /ui/navigation/underline-tabs#guidelines.',
            examples: [
                {
                    label: 'Default (md)',
                    description: 'h-8 px-3 text-base rounded-md. Click a chip to select it.',
                    render: <FilterChipsDemo />,
                    usage: `import { FilterChip, FilterChips } from '@dimensiondev/ui/FilterChips';

<FilterChips>
  <FilterChip selected={selected === 'active'} onClick={() => setSelected('active')}>
    Active
  </FilterChip>
  <FilterChip selected={selected === 'resolved'} onClick={() => setSelected('resolved')}>
    Resolved
  </FilterChip>
</FilterChips>`,
                },
                {
                    label: 'size="sm"',
                    description: 'h-6 px-1.5 text-xs leading-6 — compact chips.',
                    render: <FilterChipsDemo size="sm" />,
                    usage: `<FilterChip size="sm" selected={selected} onClick={onSelect}>Coins</FilterChip>`,
                },
                {
                    label: 'size="source"',
                    description:
                        'h-8 px-3 text-xs — HomeTab, SourceNav, TokenSwitcher, CommunityTypeTab. HomeTab also passes touchTarget.',
                    render: <FilterChipsDemo size="source" />,
                    usage: `<FilterChip size="source" selected={selected} onClick={onSelect}>
  Farcaster
</FilterChip>`,
                },
                {
                    label: 'size="category"',
                    description: 'h-[30px] px-1.5 text-xs — PredictionSourceNav categories.',
                    render: <FilterChipsDemo size="category" />,
                    usage: `<FilterChip size="category" selected={selected} onClick={onSelect}>Trending</FilterChip>`,
                },
                {
                    label: 'size="token"',
                    description: 'h-6 rounded-lg px-1.5 text-sm font-medium — SearchTokenResults.',
                    render: <FilterChipsDemo size="token" />,
                    usage: `<FilterChip size="token" selected={selected} onClick={onSelect}>Coins</FilterChip>`,
                },
                {
                    label: 'size="bracket"',
                    description: 'rounded-lg px-3 py-1.5 text-sm font-bold (32px) — PredictionBracketRoundTabs.',
                    render: <FilterChipsDemo size="bracket" />,
                    usage: `<FilterChip size="bracket" selected={selected} onClick={onSelect}>
  Semifinals
</FilterChip>`,
                },
                {
                    label: 'gap="loose"',
                    description: 'gap-x-2 space-x-2 (16px) — CommunityTypeTab. Default gap is 8px.',
                    render: <FilterChipsDemo size="sm" gap="loose" />,
                    usage: `<FilterChips gap="loose">
  <FilterChip size="sm" selected={selected} onClick={onSelect}>Bluesky</FilterChip>
</FilterChips>`,
                },
                {
                    label: 'touchTarget',
                    description: 'Keeps the visible chip height; stretches the hit area to 44px on mobile (HomeTab).',
                    render: <FilterChipsDemo size="source" touchTarget />,
                    usage: `<FilterChip size="source" touchTarget selected={selected} onClick={onSelect}>
  Farcaster
</FilterChip>`,
                },
                {
                    label: 'shape="pill"',
                    description: 'h-7 min-w-10 rounded-full — 28px fully-rounded chip.',
                    render: <FilterChipsDemo shape="pill" />,
                    usage: `<FilterChip shape="pill" selected={selected} component={Link} href={href}>
  Posts
</FilterChip>`,
                },
                {
                    label: 'component={Link}',
                    description: 'Renders as a link with aria-current="page" when selected.',
                    render: (
                        <Swatch label="link" className="w-full">
                            <FilterChips>
                                <FilterChip component={Link} href="/navigation/filter-chips" selected>
                                    Active
                                </FilterChip>
                                <FilterChip
                                    component={Link}
                                    href="/navigation/underline-tabs#guidelines"
                                    selected={false}
                                >
                                    Guidelines
                                </FilterChip>
                            </FilterChips>
                        </Swatch>
                    ),
                    usage: `<FilterChip component={Link} href={href} selected={isActive}>
  {label}
</FilterChip>`,
                },
            ],
        },
        {
            slug: 'tabs',
            title: 'Tabs',
            description:
                'Live @dimensiondev/ui/Tabs — the segmented control (solid), the bordered pill switcher (subtle), and the filled pill switcher (filled: solid selected pill, no track), controlled through value/onChange, with edge arrow buttons once content overflows. The underline strip is UnderlineTabs. Click a tab to switch.',
            examples: [
                {
                    label: 'Solid',
                    description:
                        'Segmented control for peer filters such as a time range. Active: bg-bg text-highlight. Inactive: text-second.',
                    render: <TabsDemo variant="solid" />,
                    usage: `import { Tab, Tabs } from '@dimensiondev/ui/Tabs';

const [value, setValue] = useState('posts');

<Tabs value={value} onChange={setValue} variant="solid">
  <Tab value="posts">Posts</Tab>
  <Tab value="replies">Replies</Tab>
</Tabs>`,
                },
                {
                    label: 'Subtle',
                    description:
                        'Pill switcher. Active: border-secondaryLine bg-bg text-main. Inactive: border-transparent text-third.',
                    render: <TabsDemo variant="subtle" />,
                    usage: `<Tabs value={value} onChange={setValue} variant="subtle">
  <Tab value="posts">Posts</Tab>
</Tabs>`,
                },
                {
                    label: 'Filled',
                    description:
                        'Filled pill switcher: the selected pill is solid (bg-main), with no track. Internal gap-1.5 spaces avatar/icon and suffix children. Used on Profile assets; token category tabs plus the token sub-filters (Holders / Transactions / Feeds); and the prediction/sport event info tabs (PredictionBaseInfoTabs).',
                    render: <TabsDemo variant="filled" withSuffix />,
                    usage: `<Tabs value={value} onChange={setValue} variant="filled">
  <Tab value="top-10">
    Top 10
    <span className="opacity-70">61.57%</span>
  </Tab>
  <Tab value="holders">Holders</Tab>
</Tabs>`,
                },
            ],
        },
        {
            slug: 'tab-bar',
            title: 'Tab Bar',
            description:
                'Live @dimensiondev/ui/TabBar + TabBarList + TabBarItem — the tab strip on its own, with no panels: no ids, no aria-controls, no content component, for navigation bars whose "panel" is a route. Selected state is published as data-state="active" | "inactive", the same attribute Radix Tabs writes, so data-[state=active]:* class strings port over unchanged. Ships no variants and no copy — every class comes from the call site. Arrow Left/Right, Home and End move focus and select as they go (Radix\'s automatic activation); disabled items are skipped. When value matches no item the tablist itself becomes the tab stop and hands focus to the first enabled tab, so the strip is never keyboard-unreachable. component={Link} replaces asChild, putting role="tab" on the anchor — there disabled is published as aria-disabled, since the DOM attribute is button-only. Non-tab children inside the list, such as a trailing action link, are rendered untouched and stay out of the roving order.',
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
    <TabBarItem component={Link} to={path} key={path} value={path} className={TAB_CLASS_NAME}>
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
            slug: 'mobile-tab-bar',
            title: 'Mobile Tab Bar',
            description:
                'Live @dimensiondev/ui/MobileTabBar — the fixed bottom navigation of the mobile shell (#11852). Icons only, 56px plus env(safe-area-inset-bottom), every cell is a full-height touch target with an aria-label. The active tab shows the filled glyph on a bg-lightBg pill; a tab with href renders the app Link passed as LinkComponent, one without runs onClick (the wallet tab opens the wallet panel). translucent switches to a glass background and dims inactive icons while the page scrolls down; the bar never hides. badge takes a count or true for a dot and is visual only, so fold the count into label.',
            examples: [
                {
                    label: 'Signed in',
                    description: 'Tap a tab to move the active pill. Wallet runs an action instead of navigating.',
                    render: <MobileTabBarDemo />,
                    usage: `import { useScrollDirection } from '@dimensiondev/hooks/useScrollDirection';
import { MobileTabBar } from '@dimensiondev/ui/MobileTabBar';

const scrollDirection = useScrollDirection();

<MobileTabBar
  label={t\`Primary\`}
  LinkComponent={Link}
  activeKey={activeKey}
  translucent={scrollDirection === 'down'}
  items={[
    { key: 'home', label: t\`Home\`, icon: HomeIcon, href: '/' },
    { key: 'wallet', label: t\`Wallet\`, icon: WalletIcon, onClick: openWallet },
    { key: 'notifications', label: t\`Notifications\`, icon: NotificationIcon, href: '/notifications', badge: unread },
  ]}
/>`,
                },
                {
                    label: 'Translucent (scrolling down)',
                    description: 'Glass background over the page content; inactive icons dim.',
                    render: <MobileTabBarDemo translucent />,
                    usage: `<MobileTabBar translucent {...props} />`,
                },
                {
                    label: 'Signed out',
                    description: 'Sign in is the one prominent, brand-filled cell.',
                    render: <MobileTabBarDemo signedOut />,
                    usage: `{ key: 'sign-in', label: t\`Sign in\`, icon: UserIcon, onClick: openLogin, prominent: true }`,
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
                    usage: `import { ArrowUpRightIcon } from '@dimensiondev/icons/ArrowUpRightIcon';
import { ExternalLink } from '@dimensiondev/ui/ExternalLink';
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
            slug: 'underline-tabs',
            title: 'Underline Tabs',
            description:
                'Live @dimensiondev/ui/UnderlineTabs + UnderlineTab — the one underline tab bar. Scroll arrows appear once the tabs overflow. branded (default true) colours the active tab with the brand highlight; false uses the main text colour. size="lg" is page-level navigation, size="md" is tabs inside content. sticky (default true) pins it under the page header; turn it off for in-content tabs. UnderlineTab renders a button by default or any link component through component. getUnderlineTabClassName gives the same look to elements that cannot be an item, such as TabBarItem.',
            examples: [
                {
                    label: 'Branded, large',
                    description: 'Page-level navigation. The second bar overflows, so its arrows show.',
                    render: <UnderlineTabsDemo branded size="lg" />,
                    usage: `import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';

<UnderlineTabs isStickyOffset={IS_APPLE && IS_SAFARI}>
  {tabs.map((tab) => (
    <UnderlineTab component={Link} key={tab.href} href={tab.href} active={tab.href === pathname}>
      {tab.label}
    </UnderlineTab>
  ))}
</UnderlineTabs>`,
                },
                {
                    label: 'Branded, medium',
                    description: 'Tabs inside content, such as a market detail page.',
                    render: <UnderlineTabsDemo branded size="md" />,
                    usage: `<UnderlineTabs sticky={false} size="md">
  {tabs.map((tab) => (
    <UnderlineTab key={tab.value} active={value === tab.value} onClick={() => setValue(tab.value)}>
      {tab.label}
    </UnderlineTab>
  ))}
</UnderlineTabs>`,
                },
                {
                    label: 'Neutral, medium',
                    description: 'branded={false}: the active tab uses the main text colour, as in apps/wallet.',
                    render: <UnderlineTabsDemo branded={false} size="md" />,
                    usage: `<UnderlineTabs sticky={false} branded={false} size="md">…</UnderlineTabs>`,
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
                "A stack of @dimensiondev/ui/BaseMenuItem rows showing the pattern every sidebar entry follows: the active route shows the icon's filled style, every other row shows its @dimensiondev/ui/SidebarMenuIcon outline, and hovering a row plays that glyph's own one-shot motion (the bell rings, the gear turns a notch) on a shared duration and easing. BaseMenuItem drives the trigger. Click a row to move the active state.",
            examples: [
                {
                    render: <SidebarMenuDemo />,
                    usage: `import { HomeIcon } from '@dimensiondev/icons/HomeIcon';
import { BaseMenuItem } from '@dimensiondev/ui/BaseMenuItem';
import { SidebarMenuIcon } from '@dimensiondev/ui/SidebarMenuIcon';
import { Link } from '#/components/Link.js';

<BaseMenuItem
  href="/home"
  isSelected={isSelected}
  collapsed={collapsed}
  menuName={<Trans>Home</Trans>}
  icon={
    <span className="relative flex size-5 items-center justify-center">
      {isSelected ? <HomeIcon variant="filled" width={20} height={20} /> : <SidebarMenuIcon name="home" />}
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

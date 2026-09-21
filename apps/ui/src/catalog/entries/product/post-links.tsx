import '@dimensiondev/ui/post-links/snap/Snap.css';

import type { CatalogCategory } from '#/catalog/types.js';
import {
    FrameCardDemo,
    MiniAppCardDemo,
    OpenGraphCardDemo,
    PostLinksTimelineDemo,
    SpaceCardDemo,
    TokenEmbedCardDemo,
} from '#/components/catalog/product/post-links/PostLinksDemo.js';
import { SnapAccentSwatchDemo, SnapCardDemo } from '#/components/catalog/product/post-links/SnapDemo.js';

export const postLinksCategory: CatalogCategory = {
    slug: 'post-links',
    section: 'product',
    label: 'Post Links',
    description:
        'The rich embeds a timeline post renders below its text — OpenGraph link cards, Farcaster mini apps (Frame V2), Frames (V1), and Snaps (the server-driven JSON UI protocol). The worker classifies each URL in a cast; these @dimensiondev/ui primitives render the result. apps/web wraps them with the oembed fetch, the isLarge sizing, the Farcaster frame host, the Snap JFS submit / open-url / token actions, the viewer modal, and the auth guard (components/Oembed, components/Frame, components/Snap, components/Posts/PostLinks.tsx).',
    entries: [
        {
            slug: 'timeline',
            title: 'Timeline',
            description:
                'A feed of posts, each ending in a different post-link embed: OG hero card, OG compact card, a mini app, a Frame V1 poll, a manifest-only mini app, and a plain link. This is how PostLinks.tsx stitches the cards under PostBodyContent in apps/web.',
            examples: [
                {
                    render: <PostLinksTimelineDemo />,
                    usage: `import { OpenGraphCard } from '@dimensiondev/ui/OpenGraphCard';
import { MiniAppCard } from '@dimensiondev/ui/MiniAppCard';
import { FrameCard } from '@dimensiondev/ui/FrameCard';

// apps/web: PostLinks.tsx classifies post.metadata.content.oembedUrls, then
// renders one card per result under the post body.
{result.oembed ? <OpenGraphCard og={result.oembed.og} LinkComponent={Link} /> : null}
{result.frame?.x_version === 2 ? <MiniAppCard frame={result.frame} LinkComponent={Link} /> : null}
{result.frame?.x_version === 1 ? <FrameCard frame={result.frame} LinkComponent={Link} /> : null}`,
                },
            ],
        },
        {
            slug: 'opengraph-card',
            title: 'OpenGraph Card',
            description:
                'Live @dimensiondev/ui/OpenGraphCard — the oembed link preview. `og.isLarge` picks the 16:9 hero layout or the compact square-thumbnail layout; `minimized` squeezes a large OG into the horizontal 120px card (image left, title/description/domain right) when the post surfaces its own media or other rich embeds; with no image it degrades to PureLink. The app owns the isLarge and minimized decisions and the oembed fetch.',
            examples: [
                {
                    label: 'large / minimized / compact / no image',
                    render: <OpenGraphCardDemo />,
                    usage: `import { OpenGraphCard } from '@dimensiondev/ui/OpenGraphCard';

<OpenGraphCard og={oembed.og} minimized={isMinimizedLargeOembed} LinkComponent={Link} />`,
                },
            ],
        },
        {
            slug: 'mini-app-card',
            title: 'Mini App Card',
            description:
                'Live @dimensiondev/ui/MiniAppCard — the Farcaster mini app (Frame V2) preview: splash-tinted 3:2 hero, primary launch button, source footnote. The button label resolves imageUrl/title through x_manifest. Pass `primaryButton` to mirror the running mini app’s setPrimaryButton state (text / hidden / loading / disabled); `onOpen` fires the app’s login guard + viewer modal.',
            examples: [
                {
                    label: 'launch_frame + manifest-only',
                    render: <MiniAppCardDemo />,
                    usage: `import { MiniAppCard } from '@dimensiondev/ui/MiniAppCard';

<MiniAppCard
  frame={frame}
  primaryButton={primaryButton}
  onOpen={openViewer}
  fallbackSrc={isDark ? darkFallback : lightFallback}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'space-card',
            title: 'Space Card',
            description:
                'Live @dimensiondev/ui/post-links/SpaceCard — the X/Twitter Space embed: a purple surface with state pills (live / scheduled / ended / canceled), the Space title, and the host row. The app owns the getSpace fetch, the X login guard, and the tag-string composition; the non-content states (loading, error, empty, auth fallback) reuse SpaceCardShell. See apps/web components/Posts/TweetSpace.tsx.',
            examples: [
                {
                    label: 'live / scheduled / ended / loading / empty',
                    render: <SpaceCardDemo />,
                    usage: `import { SpaceCard, SpaceCardShell, SpaceCardLoading } from '@dimensiondev/ui/post-links/SpaceCard';

<SpaceCard
  href={\`https://x.com/i/spaces/\${space.id}\`}
  title={space.title}
  tags={tags}
  host={creator ? { name: creator.displayName, avatar: <Avatar src={creator.pfp} size={18} />, badge: <ProfileVerifyBadge profile={creator} /> } : undefined}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'token-embed-card',
            title: 'Token Embed Card',
            description:
                'Live @dimensiondev/ui/post-links/TokenEmbedCard — the card shown for a contract-address post link (and Farcaster token URLs): icon + ticker, address with a copy button, market cap / rank, 24h change, price, and a sparkline. The app owns the token / price / security fetches and injects the icon, security badge, swap button and chart as slots. See apps/web components/EmbedCards/TokenCard.tsx.',
            examples: [
                {
                    label: 'full / stablecoin / chart loading',
                    render: <TokenEmbedCardDemo />,
                    usage: `import { TokenEmbedCard } from '@dimensiondev/ui/post-links/TokenEmbedCard';

<TokenEmbedCard
  symbol={token.symbol}
  tokenPageUrl={resolveTokenPageUrl({ identity: token.symbol, address, chainId })}
  address={address}
  addressLabel={formatAddress(address, 4)}
  marketCap={market_cap ? \`$\${formatMarketCap(market_cap)}\` : undefined}
  rank={rank}
  changePercent={market?.price_change_percentage_24h_in_currency ?? null}
  price={renderShrankPrice(formatPrice(price) ?? '-')}
  isUp={isUp}
  isChartLoading={isPending}
  icon={<TokenIcon icon={token.logoURL} chainId={chainId} name={token.name} width={30} height={30} />}
  securityBadge={tokenSecurity ? <SecurityBadge security={tokenSecurity} /> : undefined}
  swapButton={tradable ? <SwapButton … /> : undefined}
  chart={<SimplePriceChart records={priceStats} className="size-full" />}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'frame-card',
            title: 'Frame Card',
            description:
                'Live @dimensiondev/ui/FrameCard — the Farcaster Frame (V1) card: hero image, optional text input, up to four action buttons. The app drives the frame state machine: it advances `frame` and toggles `loading` in response to `onButtonClick`, and guards auth before Post actions. `readonly` freezes it for the compose preview.',
            examples: [
                {
                    label: 'interactive poll',
                    render: <FrameCardDemo />,
                    usage: `import { FrameCard } from '@dimensiondev/ui/FrameCard';

<FrameCard
  frame={latestFrame ?? frame}
  loading={isLoadingNextFrame}
  onButtonClick={handleClick}
  LinkComponent={Link}
/>`,
                },
            ],
        },
        {
            slug: 'snap-card',
            title: 'Snap Element Renderer',
            description:
                'Live @dimensiondev/ui/post-links/snap/SnapElementRenderer + SnapContextProvider — the recursive renderer for a Snap UI tree. Every interactive element (input, slider, switch, toggle group, cell grid) reads and writes field state through SnapContextProvider; the accent theme colour drives buttons, badges, charts, and progress. Pick an accent above; interact with the fields; `onAction` fires on button press. Toggle `pending` to pass `loading` — the app sets it while a submit is in flight, which disables every SnapButton. The accent palette itself (eight Rosé Pine colours) ships as CSS custom properties in Snap.css, consumed through arbitrary-value classes (bg-[var(--snap-palette-blue)] …), so no Tailwind config is required; light/dark values switch with the theme class.',
            examples: [
                {
                    label: 'element renderer',
                    render: <SnapCardDemo />,
                    usage: `import { SnapContextProvider } from '@dimensiondev/ui/post-links/snap/SnapContext';
import { SnapElementRenderer } from '@dimensiondev/ui/post-links/snap/SnapElementRenderer';
import '@dimensiondev/ui/post-links/snap/Snap.css';

<SnapContextProvider accent={snap.theme?.accent ?? 'purple'} loading={submitting} onFieldsChange={setFields}>
  <SnapElementRenderer elementId={snap.ui.root} ui={snap.ui} onAction={dispatch} />
</SnapContextProvider>`,
                },
                {
                    label: 'accent colors',
                    description:
                        'The eight Farcaster Snap accent colours (Rosé Pine), shipped as CSS custom properties in @dimensiondev/ui/post-links/snap/Snap.css. Light/dark values switch with the theme class.',
                    render: <SnapAccentSwatchDemo />,
                    usage: `import '@dimensiondev/ui/post-links/snap/Snap.css';

<span className="bg-[var(--snap-palette-blue)]" />`,
                },
            ],
        },
    ],
};

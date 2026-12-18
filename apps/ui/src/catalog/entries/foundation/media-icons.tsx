import '@dimensiondev/ui/EventGiftIcon.css';

import { RelatedWalletSource, Source } from '@dimensiondev/enums';
import { Avatar } from '@dimensiondev/ui/Avatar';
import { ChainIcon } from '@dimensiondev/ui/ChainIcon';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { EventGiftIcon } from '@dimensiondev/ui/EventGiftIcon';
import { Indicator } from '@dimensiondev/ui/Indicator';
import { Player } from '@dimensiondev/ui/Player';
import { ProfileSourceIcon } from '@dimensiondev/ui/ProfileSourceIcon';
import { RelatedSourceIcon } from '@dimensiondev/ui/RelatedSourceIcon';
import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';
import { SidebarMenuIcon } from '@dimensiondev/ui/SidebarMenuIcon';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { getSquareChainIcon, SquareChainIcon } from '@dimensiondev/ui/SquareChainIcon';
import { SuperfortuneSpinningIcon } from '@dimensiondev/ui/SuperfortuneSpinningIcon';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import { XIcon } from '@dimensiondev/ui/XIcon';
import { cn } from '@dimensiondev/utils/cn';

import type { CatalogCategory } from '#/catalog/types.js';
import { EventGiftIconDemo } from '#/components/catalog/foundation/media-icons/EventGiftIconDemo.js';
import { HlsPlayerDemo } from '#/components/catalog/foundation/media-icons/HlsPlayerDemo.js';
import {
    ImageCarouselDemo,
    ImageCarouselReadonlyDemo,
} from '#/components/catalog/foundation/media-icons/ImageCarouselDemo.js';
import { SidebarMotionIconGallery } from '#/components/catalog/foundation/media-icons/SidebarMotionIconGallery.js';
import { SwiperIndicatorDemo } from '#/components/catalog/foundation/media-icons/SwiperIndicatorDemo.js';
import { Swatch } from '#/components/catalog/shared/Swatch.js';
import { SwatchGrid } from '#/components/catalog/shared/SwatchGrid.js';

// Every chain @dimensiondev/ui/ChainIcon can resolve an icon for, rendered as a
// gallery so the catalog documents the full set served from firefly.social.
const CHAIN_ICON_GALLERY: ReadonlyArray<{ label: string; chainId: number }> = [
    { label: 'Ethereum', chainId: 1 },
    { label: 'BSC', chainId: 56 },
    { label: 'Base', chainId: 8453 },
    { label: 'Polygon', chainId: 137 },
    { label: 'Arbitrum', chainId: 42161 },
    { label: 'Optimism', chainId: 10 },
    { label: 'Avalanche', chainId: 43114 },
    { label: 'Gnosis', chainId: 100 },
    { label: 'Scroll', chainId: 534352 },
    { label: 'Linea', chainId: 59144 },
    { label: 'Blast', chainId: 81457 },
    { label: 'zkSync', chainId: 324 },
    { label: 'Zora', chainId: 7777777 },
    { label: 'Celo', chainId: 42220 },
    { label: 'Fantom', chainId: 250 },
    { label: 'Aurora', chainId: 1313161554 },
    { label: 'Metis', chainId: 1088 },
    { label: 'Mantle', chainId: 5000 },
    { label: 'X Layer', chainId: 196 },
    { label: 'Conflux', chainId: 1030 },
    { label: 'Plasma', chainId: 9745 },
    { label: 'Lens', chainId: 232 },
    { label: 'Solana', chainId: 101 },
    { label: 'Robinhood', chainId: 4663 },
];

export const mediaIconsCategory: CatalogCategory = {
    slug: 'media-icons',
    section: 'foundation',
    label: 'Media & Icons',
    description: 'Avatars, token/chain icons, and source badges.',
    entries: [
        {
            slug: 'avatar',
            title: 'Avatar',
            description:
                'Live @dimensiondev/ui/Avatar — a fixed-size rounded avatar with a resilient src fallback chain (CDN-optimized src → raw src → firefly default avatar → a bg-secondary CSS circle when every candidate fails). Rewrites imgur and cdn.stamp.fyi/avatar/eth: URLs; the default avatar follows the OS colour scheme.',
            examples: [
                {
                    render: (
                        <SwatchGrid>
                            <Swatch label="24px">
                                <Avatar
                                    size={24}
                                    alt=""
                                    src="https://cdn.stamp.fyi/avatar/eth:0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
                                />
                            </Swatch>
                            <Swatch label="40px">
                                <Avatar
                                    size={40}
                                    alt=""
                                    src="https://cdn.stamp.fyi/avatar/eth:0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
                                />
                            </Swatch>
                            <Swatch label="64px">
                                <Avatar
                                    size={64}
                                    alt=""
                                    src="https://cdn.stamp.fyi/avatar/eth:0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045"
                                />
                            </Swatch>
                            <Swatch label="empty (CSS circle)">
                                <Avatar size={40} alt="" src="" fallbackUrl="" />
                            </Swatch>
                            <Swatch label="fallbackSeed">
                                <div className="flex gap-2">
                                    <Avatar
                                        size={40}
                                        alt=""
                                        fallbackSeed="0x56687bf447db6ffa42ffe2204a05edaa20f55839"
                                    />
                                    <Avatar
                                        size={40}
                                        alt=""
                                        fallbackSeed="0x204f72f35326db932158cba6adff0b9a1da95e14"
                                    />
                                    <Avatar
                                        size={40}
                                        alt=""
                                        fallbackSeed="0x1f2dd6d473f3e824cd2f8a89d9c69fb96f6ad0cf"
                                    />
                                </div>
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { Avatar } from '@dimensiondev/ui/Avatar';

<Avatar size={40} src={profile.pfp} alt={profile.handle} />

// Lists of wallets, where many avatars are missing: tint the default avatar per address.
<Avatar size={40} src={trader.avatar} fallbackSeed={trader.address} />`,
                },
            ],
        },
        {
            slug: 'avatar-group',
            title: 'Avatar Group',
            referenceOnly: true,
            description:
                'Style reference only — out of scope for @dimensiondev/ui, same reason as Avatar. relative inline-flex items-center, -ml-2.5 overlap from the second avatar on.',
            examples: [
                {
                    render: (
                        <div className="flex items-center">
                            {[0, 1, 2].map((i) => (
                                <span
                                    key={i}
                                    style={{ zIndex: 3 - i }}
                                    className={cn(
                                        'size-10 rounded-full border-2 border-primaryBottom bg-secondary',
                                        i > 0 ? '-ml-2.5' : null,
                                    )}
                                />
                            ))}
                        </div>
                    ),
                    usage: `<div className="flex items-center">
  <span className="size-10 rounded-full border-2 border-primaryBottom bg-secondary" />
  <span className="-ml-2.5 size-10 rounded-full border-2 border-primaryBottom bg-secondary" />
  <span className="-ml-2.5 size-10 rounded-full border-2 border-primaryBottom bg-secondary" />
</div>`,
                },
            ],
        },
        {
            slug: 'icons',
            title: 'Icons',
            description:
                'Brand and source marks from @dimensiondev/ui — token and chain logos, social / profile / related-source badges, the X mark and the Superfortune spinner. These carry their own colours and assets; the currentColor glyph set (@dimensiondev/icons) is documented under Design › Icons, and the animated sidebar glyphs under Sidebar Motion Icons.',
            examples: [
                {
                    label: 'Token Icon',
                    description:
                        "TokenIcon — a token logo with a chain badge in the bottom-right corner: the SquareChainIcon tile (theme-aware) when the chain has one, else the round ChainIcon in a white ring. Resolves the logo from chainId + address (or an explicit icon url), tries a CDN-optimized variant first, and falls back to a bg-main circle with the token's first letter.",
                    render: (
                        <SwatchGrid>
                            <Swatch label="icon + chain badge">
                                <TokenIcon
                                    icon="https://firefly.social/image/chains/ethereum.png"
                                    name="Ethereum"
                                    chainId={1}
                                    size={24}
                                />
                            </Swatch>
                            <Swatch label="letter fallback">
                                <TokenIcon name="Unknown" chainId={8453} size={24} />
                            </Swatch>
                            <Swatch label="no badge">
                                <TokenIcon
                                    icon="https://firefly.social/image/chains/ethereum.png"
                                    name="Ethereum"
                                    size={24}
                                    disableBadge
                                />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { TokenIcon } from '@dimensiondev/ui/TokenIcon';

<TokenIcon chainId={1} address={tokenAddress} name={tokenName} size={36} />
<TokenIcon icon={logoUrl} name={tokenName} disableBadge />`,
                },
                {
                    label: 'Chain Icon',
                    description:
                        'ChainIcon — a rounded chain logo resolved from a numeric chainId (with a CoinGecko network-slug fallback and a DeBank fallback). Renders nothing when the chain is unknown and allowEmpty is set.',
                    render: (
                        <SwatchGrid>
                            <Swatch label="Ethereum">
                                <ChainIcon chainId={1} size={24} />
                            </Swatch>
                            <Swatch label="BSC">
                                <ChainIcon chainId={56} size={24} />
                            </Swatch>
                            <Swatch label="Base">
                                <ChainIcon chainId={8453} size={24} />
                            </Swatch>
                            <Swatch label="CoinGecko slug">
                                <ChainIcon chainId={undefined} coingeckoChain="polygon-pos" size={24} />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { ChainIcon } from '@dimensiondev/ui/ChainIcon';

<ChainIcon chainId={1} size={28} />
<ChainIcon chainId={undefined} coingeckoChain="polygon-pos" size={28} />
<ChainIcon chainId={unknownId} allowEmpty />`,
                },
                {
                    label: 'Chain Icon · every chain',
                    description: 'The full set ChainIcon resolves an icon for, served from firefly.social.',
                    render: (
                        <SwatchGrid>
                            {CHAIN_ICON_GALLERY.map((chain) => (
                                <Swatch key={chain.chainId} label={chain.label}>
                                    <ChainIcon chainId={chain.chainId} size={24} />
                                </Swatch>
                            ))}
                        </SwatchGrid>
                    ),
                    usage: `// Every chain ChainIcon resolves an icon for.
{CHAIN_ICON_GALLERY.map((chain) => (
    <ChainIcon key={chain.chainId} chainId={chain.chainId} size={28} />
))}`,
                },
                {
                    label: 'Square Chain Icon',
                    description:
                        'SquareChainIcon — the squircle tiles from the Foundations _Chains_Networks set, light (brand tile + white glyph) and dark (dark tile + brand glyph) via isDark. Renders nothing for chains without a tile (Gnosis, Plasma, …); getSquareChainIcon tells callers when to fall back to ChainIcon, as the wallet does for its chain lists and TokenIcon badge.',
                    render: (
                        <SwatchGrid>
                            {CHAIN_ICON_GALLERY.filter((chain) => getSquareChainIcon(chain.chainId)).map((chain) => (
                                <Swatch key={chain.chainId} label={chain.label}>
                                    <span className="flex items-center gap-2">
                                        <SquareChainIcon chainId={chain.chainId} size={24} />
                                        <SquareChainIcon chainId={chain.chainId} size={24} isDark />
                                    </span>
                                </Swatch>
                            ))}
                        </SwatchGrid>
                    ),
                    usage: `import { getSquareChainIcon, SquareChainIcon } from '@dimensiondev/ui/SquareChainIcon';

<SquareChainIcon chainId={1} size={24} />
<SquareChainIcon chainId={1} size={24} isDark={isDarkMode} />

// Fall back to the round icon for chains the set does not cover.
{getSquareChainIcon(chainId) ? <SquareChainIcon chainId={chainId} isDark={isDarkMode} /> : <ChainIcon chainId={chainId} />}`,
                },
                {
                    label: 'Social Source Icon',
                    description: 'SocialSourceIcon — real per-platform SVG marks from packages/assets.',
                    render: (
                        <SwatchGrid>
                            <Swatch label="Lens">
                                <SocialSourceIcon source={Source.Lens} size={24} />
                            </Swatch>
                            <Swatch label="Farcaster">
                                <SocialSourceIcon source={Source.Farcaster} size={24} />
                            </Swatch>
                            <Swatch label="Twitter / X">
                                <SocialSourceIcon source={Source.Twitter} size={24} />
                            </Swatch>
                            <Swatch label="Bluesky">
                                <SocialSourceIcon source={Source.Bsky} size={24} />
                            </Swatch>
                            <Swatch label="colorful">
                                <SocialSourceIcon source={Source.Lens} size={24} colorful />
                            </Swatch>
                            <Swatch label="square">
                                <SocialSourceIcon source={Source.Farcaster} size={24} square />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { Source } from '@dimensiondev/enums';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';

<SocialSourceIcon source={Source.Lens} size={24} />
<SocialSourceIcon source={Source.Farcaster} size={24} />
<SocialSourceIcon source={Source.Twitter} size={24} />
<SocialSourceIcon source={Source.Bsky} size={24} />`,
                },
                {
                    label: 'Profile Source Icon',
                    description:
                        'ProfileSourceIcon — social sources plus Firefly / Google / Apple / Email / Telegram. Apple and Email swap assets via isDark; apps/web wraps this with useIsDarkMode so callers can omit isDark.',
                    render: (
                        <SwatchGrid>
                            <Swatch label="Firefly">
                                <ProfileSourceIcon source={Source.Firefly} size={24} />
                            </Swatch>
                            <Swatch label="Google">
                                <ProfileSourceIcon source={Source.Google} size={24} />
                            </Swatch>
                            <Swatch label="Apple · light">
                                <ProfileSourceIcon source={Source.Apple} size={24} />
                            </Swatch>
                            <Swatch label="Apple · dark">
                                <ProfileSourceIcon source={Source.Apple} size={24} isDark />
                            </Swatch>
                            <Swatch label="Email">
                                <ProfileSourceIcon source={Source.Email} size={24} />
                            </Swatch>
                            <Swatch label="Telegram">
                                <ProfileSourceIcon source={Source.Telegram} size={24} />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { Source } from '@dimensiondev/enums';
import { ProfileSourceIcon } from '@dimensiondev/ui/ProfileSourceIcon';

<ProfileSourceIcon source={Source.Firefly} size={24} />
<ProfileSourceIcon source={Source.Google} size={24} />
<ProfileSourceIcon source={Source.Apple} size={24} isDark />
<ProfileSourceIcon source={Source.Email} size={24} />
<ProfileSourceIcon source={Source.Telegram} size={24} />`,
                },
                {
                    label: 'X Icon',
                    description:
                        'XIcon — Twitter/X mark with circle/square shapes and light/dark assets, selected via the isDark prop. apps/web wraps this with useIsDarkMode so callers can omit isDark; that wrapper is app coupling and is not extracted.',
                    render: (
                        <SwatchGrid>
                            <Swatch label="circle · light">
                                <XIcon width={24} height={24} />
                            </Swatch>
                            <Swatch label="circle · dark">
                                <XIcon width={24} height={24} isDark />
                            </Swatch>
                            <Swatch label="square · light">
                                <XIcon width={24} height={24} square />
                            </Swatch>
                            <Swatch label="square · dark">
                                <XIcon width={24} height={24} square isDark />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { XIcon } from '@dimensiondev/ui/XIcon';

<XIcon width={24} height={24} />
<XIcon width={24} height={24} isDark />
<XIcon width={24} height={24} square />
<XIcon width={24} height={24} square isDark />`,
                },
                {
                    label: 'Related Source Icon',
                    description:
                        'RelatedSourceIcon — solid-fill marks for wallet-related-account badges (renders null for sources with no icon).',
                    render: (
                        <SwatchGrid>
                            <Swatch label="Lens">
                                <RelatedSourceIcon source={RelatedWalletSource.lens} size={24} />
                            </Swatch>
                            <Swatch label="Farcaster">
                                <RelatedSourceIcon source={RelatedWalletSource.farcaster} size={24} />
                            </Swatch>
                            <Swatch label="Twitter / X">
                                <RelatedSourceIcon source={RelatedWalletSource.twitter} size={24} />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { RelatedWalletSource } from '@dimensiondev/enums';
import { RelatedSourceIcon } from '@dimensiondev/ui/RelatedSourceIcon';

<RelatedSourceIcon source={RelatedWalletSource.lens} size={20} />
<RelatedSourceIcon source={RelatedWalletSource.farcaster} size={20} />
<RelatedSourceIcon source={RelatedWalletSource.twitter} size={20} />`,
                },
                {
                    label: 'Superfortune Spinning Icon',
                    description:
                        'SuperfortuneSpinningIcon — the Superfortune entry logo with a rotating inner emblem (honours prefers-reduced-motion). durationSeconds controls rotation speed.',
                    render: (
                        <SwatchGrid>
                            <Swatch label="default (8s)">
                                <SuperfortuneSpinningIcon size={24} />
                            </Swatch>
                            <Swatch label="fast loader (1.6s)">
                                <SuperfortuneSpinningIcon size={24} durationSeconds={1.6} />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { SuperfortuneSpinningIcon } from '@dimensiondev/ui/SuperfortuneSpinningIcon';

<SuperfortuneSpinningIcon size={24} />
<SuperfortuneSpinningIcon size={24} durationSeconds={1.6} />`,
                },
            ],
        },
        {
            slug: 'qr-code',
            title: 'Scannable QR Code',
            description:
                'Live @dimensiondev/ui/ScannableQRCode — rounded-2xl bg-white p-4 wrapper around react-qr-code, with a blur + reload-icon overlay once the countdown hits 0 or the code has been scanned.',
            examples: [
                {
                    render: (
                        <SwatchGrid columns={2}>
                            <Swatch label="default">
                                <ScannableQRCode
                                    url="https://firefly.social"
                                    size={160}
                                    scanned={false}
                                    countdown={30}
                                />
                            </Swatch>
                            <Swatch label="expired">
                                <ScannableQRCode
                                    url="https://firefly.social"
                                    size={160}
                                    scanned={false}
                                    countdown={0}
                                />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';

<ScannableQRCode url="https://firefly.social" size={160} scanned={false} countdown={30} />`,
                },
            ],
        },
        {
            slug: 'sidebar-motion-icons',
            title: 'Sidebar Motion Icons',
            description:
                'Live @dimensiondev/ui/SidebarMenuIcon + @dimensiondev/ui/EventGiftIcon — the sidebar glyphs that move on hover. SidebarMenuIcon redraws the outline icons from @dimensiondev/icons (same 24-grid paths, 1.75 stroke, currentColor) with the moving parts split into named groups, and SidebarMenuIcon.css gives each glyph a one-shot move on a shared 600ms clock; BaseMenuItem triggers it by marking the row with data-icon-playing. EventGiftIcon is the "Exclusive Events" gift that bursts open (lid pops, sparks + confetti) and loops while `playing` is set. Both honour prefers-reduced-motion. The selected row shows the icon\'s filled variant instead (see Navigation › Sidebar Menu).',
            examples: [
                {
                    label: 'Menu glyphs',
                    description:
                        'Every SidebarMenuIcon name, in sidebar order. Hover a glyph to play its move: home — the house hops and the door follows a beat later; explore — the compass needle looks around; perpetuals — a pulse runs one lap of the loop while it dims; predictions — the star spins while the ball swells; messages — the envelope flap dips and settles; notifications — the bell swings and the clapper lags behind; bookmarks — the ribbon flips over; chat — the bubble pops from its tail; profile — the head nods; settings — the nut turns one facet.',
                    render: <SidebarMotionIconGallery />,
                    usage: `import { SidebarMenuIcon } from '@dimensiondev/ui/SidebarMenuIcon';

// Inside a BaseMenuItem row — the row sets data-icon-playing on hover and the glyph plays once.
<SidebarMenuIcon name="notifications" />
<SidebarMenuIcon name="settings" size={24} />`,
                },
                {
                    label: 'Exclusive Events gift',
                    description:
                        'Pass `playing` to drive the burst — the sidebar wires it to row hover and the selected state; omit it and the icon self-triggers on its own hover (pointer devices).',
                    render: (
                        <SwatchGrid columns={3}>
                            <Swatch label="hover · size-6">
                                <EventGiftIcon className="size-6" />
                            </Swatch>
                            <Swatch label="hover · size-8">
                                <EventGiftIcon className="size-8" />
                            </Swatch>
                            <Swatch label="controlled (playing)">
                                <EventGiftIconDemo />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { EventGiftIcon } from '@dimensiondev/ui/EventGiftIcon';
import '@dimensiondev/ui/EventGiftIcon.css';

// self-triggers on hover
<EventGiftIcon className="size-5" />

// controlled — e.g. from row hover
<EventGiftIcon className="size-5" playing={isHovering || isSelected} />`,
                },
                {
                    label: 'Colour',
                    description:
                        "Both glyphs stroke with currentColor, so the colour follows the parent text colour; only the gift's sparks and confetti keep their own yellow.",
                    render: (
                        <SwatchGrid columns={3}>
                            <Swatch label="text-second">
                                <span className="flex gap-3 text-second">
                                    <SidebarMenuIcon name="notifications" size={32} />
                                    <EventGiftIcon className="size-8" />
                                </span>
                            </Swatch>
                            <Swatch label="text-main">
                                <span className="flex gap-3 text-main">
                                    <SidebarMenuIcon name="notifications" size={32} />
                                    <EventGiftIcon className="size-8" />
                                </span>
                            </Swatch>
                            <Swatch label="text-fireflyBrand">
                                <span className="flex gap-3 text-fireflyBrand">
                                    <SidebarMenuIcon name="notifications" size={32} />
                                    <EventGiftIcon className="size-8" />
                                </span>
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `// colour follows the parent text colour — no fill in the markup
<span className="text-fireflyBrand">
    <SidebarMenuIcon name="notifications" />
    <EventGiftIcon className="size-5" />
</span>`,
                },
            ],
        },
        {
            slug: 'contact-avatar',
            title: 'Contact Avatar',
            description:
                'Live @dimensiondev/ui/ContactAvatar — a circular avatar (image or initials fallback) with an online-status dot, used in the DM contact list.',
            examples: [
                {
                    render: (
                        <SwatchGrid>
                            <Swatch label="initials">
                                <ContactAvatar name="Vitalik Buterin" initials="VB" />
                            </Swatch>
                            <Swatch label="online">
                                <ContactAvatar name="Vitalik Buterin" initials="VB" isOnline />
                            </Swatch>
                            <Swatch label="small">
                                <ContactAvatar name="Vitalik Buterin" initials="VB" size="sm" />
                            </Swatch>
                        </SwatchGrid>
                    ),
                    usage: `import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';

<ContactAvatar name="Vitalik Buterin" initials="VB" avatarUrl={avatarUrl} isOnline size="md" />`,
                },
            ],
        },
        {
            slug: 'indicator',
            title: 'Indicator',
            description:
                'Live @dimensiondev/ui/Indicator — a pagination-dot bar used to page through embedded cards. bg-highlight when active, opacity-50 when not.',
            examples: [
                {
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
        },
        {
            slug: 'swiper-indicator',
            title: 'Swiper Indicator',
            description:
                'Live @dimensiondev/ui/SwiperIndicator — a clickable dot-bar used under image/video/frame swipers. Click a dot to switch.',
            examples: [
                {
                    render: <SwiperIndicatorDemo />,
                    usage: `import { SwiperIndicator } from '@dimensiondev/ui/SwiperIndicator';

<SwiperIndicator activeIndex={activeIndex} total={4} onChange={setActiveIndex} />`,
                },
            ],
        },
        {
            slug: 'image-carousel',
            title: 'Image Carousel',
            description:
                'Live @dimensiondev/ui/ImageCarousel — a single row of image tiles that scrolls horizontally, used by the Compose modal for more than 4 images (X-style). Arrows page the row and hide at each scroll edge; pass onRemove for a remove badge on each tile.',
            examples: [
                {
                    label: 'Editable (20 images)',
                    render: <ImageCarouselDemo />,
                    usage: `import { ImageCarousel } from '@dimensiondev/ui/ImageCarousel';

<ImageCarousel images={images} onRemove={(image) => removeImage(image.id)} />`,
                },
                {
                    label: 'Read-only',
                    render: <ImageCarouselReadonlyDemo />,
                    usage: `<ImageCarousel images={images} />`,
                },
            ],
        },
        {
            slug: 'oembed-player',
            title: 'Oembed Player',
            description:
                'Live @dimensiondev/ui/Player — renders an allowlisted embed iframe (YouTube, Twitch, Spotify, SoundCloud, TikTok, ...) parsed out of an OG-worker-provided HTML snippet. Renders null for anything that fails the single-iframe/HTTPS/allowlisted-host checks.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="YouTube">
                                <Player html='<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" width="100%" height="220" allow="accelerometer; encrypted-media" allowfullscreen></iframe>' />
                            </Swatch>
                            <Swatch label="Spotify">
                                <Player
                                    html='<iframe src="https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT" width="100%" height="152" allow="encrypted-media"></iframe>'
                                    isSpotify
                                />
                            </Swatch>
                        </>
                    ),
                    usage: `import { Player } from '@dimensiondev/ui/Player';

<Player html={oembedHtml} isSpotify={isSpotifyEmbed} />`,
                },
            ],
        },
        {
            slug: 'hls-player',
            title: 'HLS Player',
            description:
                'Live @dimensiondev/ui/HlsPlayer — a custom-chrome hls.js/native video player with retry-with-backoff error recovery, viewport autoplay, and a live/gif/video mode switch. Cross-instance "pause every other player" coordination and stale-live-playlist reload are internal, non-configurable behavior.',
            examples: [
                {
                    render: <HlsPlayerDemo />,
                    usage: `import { HlsPlayer } from '@dimensiondev/ui/HlsPlayer';

<HlsPlayer src={stream.url} mode="live" reloadOnStaleEnd />`,
                },
            ],
        },
    ],
};

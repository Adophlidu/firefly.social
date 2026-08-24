import { PredictionPlatform, RelatedWalletSource, Source } from '@dimensiondev/enums';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { Indicator } from '@dimensiondev/ui/Indicator';
import { Player } from '@dimensiondev/ui/Player';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { RelatedSourceIcon } from '@dimensiondev/ui/RelatedSourceIcon';
import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { SuperfortuneSpinningIcon } from '@dimensiondev/ui/SuperfortuneSpinningIcon';
import { XIcon } from '@dimensiondev/ui/XIcon';
import { classNames } from '@dimensiondev/utils/classNames';

import type { CatalogCategory } from '#/catalog/types.js';
import { ChatToolCallsDemo } from '#/components/catalog/ChatToolCallsDemo.js';
import { ChatToolIconsDemo } from '#/components/catalog/ChatToolIconsDemo.js';
import { HlsPlayerDemo } from '#/components/catalog/HlsPlayerDemo.js';
import { Swatch } from '#/components/catalog/Swatch.js';
import { SwiperIndicatorDemo } from '#/components/catalog/SwiperIndicatorDemo.js';

export const mediaIconsCategory: CatalogCategory = {
    slug: 'media-icons',
    label: 'Media & Icons',
    description: 'Avatars, token/chain icons, and source badges.',
    entries: [
        {
            slug: 'chat-tool-icons',
            title: 'Chat Tool Icons',
            referenceOnly: true,
            description:
                'Style reference for the live ToolCallCard glyphs in @dimensiondev/ui. Brand rows already have dedicated marks; generic rows still share a variant glyph — review those for per-tool replacements. Icons render at 24px here; chat uses 14px.',
            examples: [
                {
                    render: <ChatToolIconsDemo />,
                    usage: `// Per-tool glyphs: packages/ui/src/toolRowModel.ts TOOL_ICON_OVERRIDES
// Prefixes: farcaster_* / lens_* / twitter_* / okx_*
// Fallback variants: market, chain, trade, social, wallet, search, read, others`,
                },
            ],
        },
        {
            slug: 'chat-tool-calls',
            title: 'Chat Tool Calls',
            referenceOnly: true,
            description:
                'Live @dimensiondev/ui ToolCallCard / ToolFeedbackWindow / TurnActivityRow — the same imports apps/chat AssistantMessage uses. The catalog only feeds Eve-shaped parts; grouping comes from buildTurnTimeline. Remote tools stay in flight for a few seconds. In-flight tools stay in a one-line Tool window; finished calls fold into Worked so Approve / Deny cannot dump every prior row. A pending approval or question parks new calls until you reply. Pause stops scheduling and folds the tail into Worked once the turn is settled (Resume unfolds). Abort fails in-flight rows; Clear drops every part; Complete waits, then marks the turn complete.',
            examples: [
                {
                    render: <ChatToolCallsDemo />,
                    usage: `import { ToolCallCard } from '@dimensiondev/ui/ToolCallCard';
import { ToolFeedbackWindow } from '@dimensiondev/ui/ToolFeedbackWindow';
import { TurnActivityRow } from '@dimensiondev/ui/TurnActivityGroup';
import { buildTurnTimeline } from '@dimensiondev/ui/turnTimeline';
// apps/chat AssistantMessage.tsx uses these same imports.`,
                },
            ],
        },
        {
            slug: 'avatar',
            title: 'Avatar',
            referenceOnly: true,
            description:
                'Style reference only — Avatar is out of scope for @dimensiondev/ui (real Image/CDN/hook coupling, see #9745). rounded-full bg-secondary object-cover — bg-secondary is the real fallback background.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="24px">
                                <span className="block size-6 rounded-full bg-secondary" />
                            </Swatch>
                            <Swatch label="40px">
                                <span className="block size-10 rounded-full bg-secondary" />
                            </Swatch>
                            <Swatch label="64px">
                                <span className="block size-16 rounded-full bg-secondary" />
                            </Swatch>
                        </>
                    ),
                    usage: `<img src={avatarUrl} className="size-10 rounded-full bg-secondary object-cover" alt="" />`,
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
                                    className={classNames(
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
            slug: 'token-icon',
            title: 'Token Icon',
            referenceOnly: true,
            description:
                "Style reference only — TokenIcon is out of scope for @dimensiondev/ui (real Image/CDN/hook coupling, see #9745). Real fallback state when the remote logo fails to load: bg-main text-primaryBottom with the token's first letter, plus a bg-white chain badge.",
            examples: [
                {
                    render: (
                        <div className="relative inline-block">
                            <span className="flex size-8 items-center justify-center rounded-full bg-main text-sm font-semibold text-primaryBottom">
                                E
                            </span>
                            <span className="absolute -bottom-px -right-1.5 overflow-hidden rounded-full bg-white p-px">
                                <span className="block size-3 rounded-full bg-link" />
                            </span>
                        </div>
                    ),
                    usage: `<div className="relative inline-block">
  <span className="flex size-8 items-center justify-center rounded-full bg-main text-sm font-semibold text-primaryBottom">
    E
  </span>
  <span className="absolute -bottom-px -right-1.5 overflow-hidden rounded-full bg-white p-px">
    <img src={chainIconUrl} className="block size-3 rounded-full" alt="" />
  </span>
</div>`,
                },
            ],
        },
        {
            slug: 'chain-icon',
            title: 'Chain Icon',
            referenceOnly: true,
            description:
                'Style reference only — ChainIcon is out of scope for @dimensiondev/ui, same reason as TokenIcon. Remote-image, rounded-full — no fixed fallback style of its own.',
            examples: [
                {
                    render: <span className="bg-secondary/40 block size-6 rounded-full" />,
                    usage: `<img src={chainIconUrl} className="block size-6 rounded-full" alt="" />`,
                },
            ],
        },
        {
            slug: 'social-source-icon',
            title: 'Social Source Icon',
            description: 'Live @dimensiondev/ui/SocialSourceIcon — real per-platform SVG marks from packages/assets.',
            examples: [
                {
                    render: (
                        <>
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
                        </>
                    ),
                    usage: `import { Source } from '@dimensiondev/enums';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';

<SocialSourceIcon source={Source.Lens} size={24} />
<SocialSourceIcon source={Source.Farcaster} size={24} />
<SocialSourceIcon source={Source.Twitter} size={24} />
<SocialSourceIcon source={Source.Bsky} size={24} />`,
                },
            ],
        },
        {
            slug: 'x-icon',
            title: 'X Icon',
            description:
                'Live @dimensiondev/ui/XIcon — Twitter/X mark with circle/square shapes and light/dark assets, selected via the isDark prop. apps/web still wraps this with useIsDarkMode so callers can omit isDark; that wrapper is app coupling and is not extracted.',
            examples: [
                {
                    render: (
                        <>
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
                        </>
                    ),
                    usage: `import { XIcon } from '@dimensiondev/ui/XIcon';

<XIcon width={24} height={24} />
<XIcon width={24} height={24} isDark />
<XIcon width={24} height={24} square />
<XIcon width={24} height={24} square isDark />`,
                },
            ],
        },
        {
            slug: 'related-source-icon',
            title: 'Related Source Icon',
            description:
                'Live @dimensiondev/ui/RelatedSourceIcon — solid-fill marks for wallet-related-account badges (renders null for sources with no icon).',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="Lens">
                                <RelatedSourceIcon source={RelatedWalletSource.lens} size={20} />
                            </Swatch>
                            <Swatch label="Farcaster">
                                <RelatedSourceIcon source={RelatedWalletSource.farcaster} size={20} />
                            </Swatch>
                            <Swatch label="Twitter / X">
                                <RelatedSourceIcon source={RelatedWalletSource.twitter} size={20} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { RelatedWalletSource } from '@dimensiondev/enums';
import { RelatedSourceIcon } from '@dimensiondev/ui/RelatedSourceIcon';

<RelatedSourceIcon source={RelatedWalletSource.lens} size={20} />
<RelatedSourceIcon source={RelatedWalletSource.farcaster} size={20} />
<RelatedSourceIcon source={RelatedWalletSource.twitter} size={20} />`,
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
                        <>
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
                        </>
                    ),
                    usage: `import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';

<ScannableQRCode url="https://firefly.social" size={160} scanned={false} countdown={30} />`,
                },
            ],
        },
        {
            slug: 'prediction-platform-icon',
            title: 'Prediction Platform Icon',
            description: 'Live @dimensiondev/ui/PredictionPlatformIcon — per-platform mark for prediction markets.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="Polymarket">
                                <PredictionPlatformIcon platform={PredictionPlatform.Polymarket} size={24} />
                            </Swatch>
                            <Swatch label="Opinion">
                                <PredictionPlatformIcon platform={PredictionPlatform.Opinion} size={24} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';

<PredictionPlatformIcon platform={PredictionPlatform.Polymarket} size={24} />`,
                },
            ],
        },
        {
            slug: 'superfortune-spinning-icon',
            title: 'Superfortune Spinning Icon',
            description:
                'Live @dimensiondev/ui/SuperfortuneSpinningIcon — the Superfortune entry logo, with a rotating inner emblem (honours prefers-reduced-motion). durationSeconds controls rotation speed.',
            examples: [
                {
                    render: (
                        <>
                            <Swatch label="default (8s)">
                                <SuperfortuneSpinningIcon size={40} />
                            </Swatch>
                            <Swatch label="fast loader (1.6s)">
                                <SuperfortuneSpinningIcon size={40} durationSeconds={1.6} />
                            </Swatch>
                        </>
                    ),
                    usage: `import { SuperfortuneSpinningIcon } from '@dimensiondev/ui/SuperfortuneSpinningIcon';

<SuperfortuneSpinningIcon size={24} />
<SuperfortuneSpinningIcon size={24} durationSeconds={1.6} />`,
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
                        <div className="flex items-center gap-3">
                            <Swatch label="initials">
                                <ContactAvatar name="Vitalik Buterin" initials="VB" />
                            </Swatch>
                            <Swatch label="online">
                                <ContactAvatar name="Vitalik Buterin" initials="VB" isOnline />
                            </Swatch>
                            <Swatch label="small">
                                <ContactAvatar name="Vitalik Buterin" initials="VB" size="sm" />
                            </Swatch>
                        </div>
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

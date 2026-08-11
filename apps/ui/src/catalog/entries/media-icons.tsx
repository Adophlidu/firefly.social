import { PredictionPlatform, RelatedWalletSource, Source } from '@dimensiondev/enums';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { Player } from '@dimensiondev/ui/Player';
import { PredictionPlatformIcon } from '@dimensiondev/ui/PredictionPlatformIcon';
import { RelatedSourceIcon } from '@dimensiondev/ui/RelatedSourceIcon';
import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';
import { SocialSourceIcon } from '@dimensiondev/ui/SocialSourceIcon';
import { SuperfortuneSpinningIcon } from '@dimensiondev/ui/SuperfortuneSpinningIcon';
import { classNames } from '@dimensiondev/utils';

import type { CatalogCategory } from '#/catalog/types.js';
import { HlsPlayerDemo } from '#/components/catalog/HlsPlayerDemo.js';
import { StickerMessageDemo } from '#/components/catalog/StickerMessageDemo.js';
import { Swatch } from '#/components/catalog/Swatch.js';

export const mediaIconsCategory: CatalogCategory = {
    slug: 'media-icons',
    label: 'Media & Icons',
    description: 'Avatars, token/chain icons, and source badges.',
    entries: [
        {
            slug: 'avatar',
            title: 'Avatar',
            description:
                'Static style reference only. rounded-full bg-secondary object-cover — bg-secondary is the real fallback background.',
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
        {
            slug: 'avatar-group',
            title: 'Avatar Group',
            description:
                'Static style reference only. relative inline-flex items-center, -ml-2.5 overlap from the second avatar on.',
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
        {
            slug: 'token-icon',
            title: 'Token Icon',
            description:
                "Static style reference only. Real fallback state when the remote logo fails to load: bg-main text-primaryBottom with the token's first letter, plus a bg-white chain badge.",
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
        {
            slug: 'chain-icon',
            title: 'Chain Icon',
            description:
                'Static style reference only. Remote-image, rounded-full — no fixed fallback style of its own.',
            render: <span className="bg-secondary/40 block size-6 rounded-full" />,
            usage: `<img src={chainIconUrl} className="block size-6 rounded-full" alt="" />`,
        },
        {
            slug: 'social-source-icon',
            title: 'Social Source Icon',
            description: 'Live @dimensiondev/ui/SocialSourceIcon — real per-platform SVG marks from packages/assets.',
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
        {
            slug: 'related-source-icon',
            title: 'Related Source Icon',
            description:
                'Live @dimensiondev/ui/RelatedSourceIcon — solid-fill marks for wallet-related-account badges (renders null for sources with no icon).',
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
        {
            slug: 'qr-code',
            title: 'Scannable QR Code',
            description:
                'Live @dimensiondev/ui/ScannableQRCode — rounded-2xl bg-white p-4 wrapper around react-qr-code, with a blur + reload-icon overlay once the countdown hits 0 or the code has been scanned.',
            render: (
                <>
                    <Swatch label="default">
                        <ScannableQRCode url="https://firefly.social" size={160} scanned={false} countdown={30} />
                    </Swatch>
                    <Swatch label="expired">
                        <ScannableQRCode url="https://firefly.social" size={160} scanned={false} countdown={0} />
                    </Swatch>
                </>
            ),
            usage: `import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';

<ScannableQRCode url="https://firefly.social" size={160} scanned={false} countdown={30} />`,
        },
        {
            slug: 'prediction-platform-icon',
            title: 'Prediction Platform Icon',
            description: 'Live @dimensiondev/ui/PredictionPlatformIcon — per-platform mark for prediction markets.',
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
        {
            slug: 'superfortune-spinning-icon',
            title: 'Superfortune Spinning Icon',
            description:
                'Live @dimensiondev/ui/SuperfortuneSpinningIcon — the Superfortune entry logo, with a rotating inner emblem (honours prefers-reduced-motion). durationSeconds controls rotation speed.',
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
        {
            slug: 'contact-avatar',
            title: 'Contact Avatar',
            description:
                'Live @dimensiondev/ui/ContactAvatar — a circular avatar (image or initials fallback) with an online-status dot, used in the DM contact list.',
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
        {
            slug: 'sticker-message',
            title: 'Sticker Message',
            description:
                'Live @dimensiondev/ui/StickerMessage — a DM sticker bubble; falls back to a metadata resource URL on load error, then an "Unsupported message" placeholder if that also fails. unsupportedMessageLabel/previewLabel/stickerAltLabel are required props (the last two also double as accessible names). Demo shows a working sticker next to a same-origin 404 URL that surfaces the unsupported-message fallback.',
            render: <StickerMessageDemo />,
            usage: `import { StickerMessage } from '@dimensiondev/ui/StickerMessage';
import { Trans } from '@lingui/react/macro';
import { t } from '@lingui/core/macro';

<StickerMessage
  url={item.url}
  fallbackUrl={item.fallbackUrl}
  onPreview={(url) => openPreviewMediaModal(url)}
  unsupportedMessageLabel={<Trans>Unsupported message</Trans>}
  previewLabel={t\`Preview sticker\`}
  stickerAltLabel={t\`Sticker\`}
/>`,
        },
        {
            slug: 'oembed-player',
            title: 'Oembed Player',
            description:
                'Live @dimensiondev/ui/Player — renders an allowlisted embed iframe (YouTube, Twitch, Spotify, SoundCloud, TikTok, ...) parsed out of an OG-worker-provided HTML snippet. Renders null for anything that fails the single-iframe/HTTPS/allowlisted-host checks.',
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
        {
            slug: 'hls-player',
            title: 'HLS Player',
            description:
                'Live @dimensiondev/ui/HlsPlayer — a custom-chrome hls.js/native video player with retry-with-backoff error recovery, viewport autoplay, and a live/gif/video mode switch. streamingErrorTitle/retryLabel/liveLabel/gifLabel and the renderErrorMessage render-prop are required; apps/web supplies the lingui-translated text. Cross-instance "pause every other player" coordination and stale-live-playlist reload are internal, non-configurable behavior.',
            render: <HlsPlayerDemo />,
            usage: `import { HlsPlayer, type HlsPlayerErrorKind } from '@dimensiondev/ui/HlsPlayer';
import { Trans } from '@lingui/react/macro';

function renderErrorMessage(kind: HlsPlayerErrorKind) {
  switch (kind) {
    case 'unavailable':
      return <Trans>Stream unavailable.</Trans>;
    // ...other kinds
  }
}

<HlsPlayer
  src={stream.url}
  mode="live"
  reloadOnStaleEnd
  streamingErrorTitle={<Trans>Streaming Error</Trans>}
  retryLabel={<Trans>Retry Stream</Trans>}
  liveLabel={<Trans>Live</Trans>}
  gifLabel={<Trans>GIF</Trans>}
  renderErrorMessage={renderErrorMessage}
/>`,
        },
    ],
};

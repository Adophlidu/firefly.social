import type { CatalogCategory } from '#/catalog/types.js';
import {
    FrameCardDemo,
    MiniAppCardDemo,
    OpenGraphCardDemo,
    PostLinksTimelineDemo,
} from '#/components/catalog/product/post-links/PostLinksDemo.js';

export const postLinksCategory: CatalogCategory = {
    slug: 'post-links',
    section: 'product',
    label: 'Post Links',
    description:
        'The rich embeds a timeline post renders below its text — OpenGraph link cards, Farcaster mini apps (Frame V2), and Frames (V1). The worker classifies each URL in a cast; these @dimensiondev/ui primitives render the result. apps/web wraps them with the oembed fetch, the isLarge sizing, the Farcaster frame host, the viewer modal, and the auth guard (components/Oembed, components/Frame, components/Posts/PostLinks.tsx).',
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
                'Live @dimensiondev/ui/OpenGraphCard — the oembed link preview. `og.isLarge` picks the 16:9 hero layout or the compact square-thumbnail layout; with no image it degrades to PureLink. The app owns the isLarge decision (it shrinks the card when other rich embeds are present) and the oembed fetch.',
            examples: [
                {
                    label: 'large / compact / no image',
                    render: <OpenGraphCardDemo />,
                    usage: `import { OpenGraphCard } from '@dimensiondev/ui/OpenGraphCard';

<OpenGraphCard og={{ ...oembed.og, isLarge }} LinkComponent={Link} />`,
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
    ],
};

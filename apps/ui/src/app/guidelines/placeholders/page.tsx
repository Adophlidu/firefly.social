import BetHistoryEmptyIcon from '@dimensiondev/assets/bet-history-empty.svg';
import ChatHistoryEmptyIcon from '@dimensiondev/assets/chat-history-empty.svg';
import EmptyStatusIcon from '@dimensiondev/assets/empty-status.svg';
import PageErrorIcon from '@dimensiondev/assets/radar.svg';
import SwapEmptyIcon from '@dimensiondev/assets/swap-empty.svg';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import type { ComponentType, ReactNode, SVGAttributes } from 'react';

import { PageHeading } from '#/components/chrome/PageHeading.js';
import { Link } from '#/esm/Link.js';

function Card({ title, file, used, children }: { title: string; file: string; used: string; children: ReactNode }) {
    return (
        <figure className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-secondaryLine bg-bg">
            <div className="flex min-h-40 items-center justify-center bg-primaryBottom p-5">{children}</div>
            <figcaption className="flex flex-col gap-1 border-t border-secondaryLine px-4 py-3">
                <p className="font-semibold text-main">{title}</p>
                <p className="font-mono text-[11px] leading-4 text-third">{file}</p>
                <p className="text-sm text-second">{used}</p>
            </figcaption>
        </figure>
    );
}

/** Shows the file for the active theme; the app's theme toggle switches between them. */
function ThemePair({ light, dark, alt }: { light: string; dark: string; alt: string }) {
    return (
        <>
            {/* Catalog copies of product assets. next/image cannot serve this folder. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={light} alt={alt} className="max-h-28 max-w-44 object-contain dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dark} alt={alt} className="hidden max-h-28 max-w-44 object-contain dark:block" />
        </>
    );
}

/** The wallet drawing lives in apps/wallet, so the catalog uses its public copy. */
function WalletNoData({ width, height, className }: SVGAttributes<SVGElement>) {
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
            src="/ui/placeholders/wallet-no-data.svg"
            alt=""
            width={typeof width === 'number' ? width : undefined}
            height={typeof height === 'number' ? height : undefined}
            className={className}
        />
    );
}

/** Picture plus the message under it, the way an empty list renders. md so the cards can be compared. */
function EmptySpot({
    illustration,
    message,
}: {
    illustration?: ComponentType<SVGAttributes<SVGElement>>;
    message: string;
}) {
    return <NoResultsFallback size="md" illustration={illustration} message={message} />;
}

function Still({ src, alt, className }: { src: string; alt: string; className?: string }) {
    return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className={className ?? 'max-h-28 max-w-full object-contain'} />
    );
}

function Group({ title, description, children }: { title: string; description: string; children: ReactNode }) {
    return (
        <section className="mb-14">
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-1 max-w-3xl text-sm text-second">{description}</p>
            <div className="mt-5 grid gap-4 md:grid-cols-2">{children}</div>
        </section>
    );
}

const SIGN_IN = [
    ['Farcaster', '/ui/placeholders/farcaster-fallback.png'],
    ['Lens', '/ui/placeholders/lens-fallback.png'],
    ['X', '/ui/placeholders/x-fallback.png'],
    ['Wallet', '/ui/placeholders/wallet-fallback.png'],
    ['Bluesky', '/ui/placeholders/bsky-fallback.png'],
] as const;

export default function PlaceholdersPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Placeholders"
                description="Every picture the product shows when an image fails or a screen has nothing to display. Loading is a skeleton or a spinner, not one of these. The file on each card is the source. Copies live in apps/ui/public/placeholders so this page can show them. SVGs that use currentColor are tinted #b1b1b1 in the copy."
            />

            <p className="-mt-6 mb-14 text-sm text-second">
                How these are drawn (kinds, canvas, keylines, line and tones) is on the{' '}
                <Link href="/illustration" className="text-fireflyBrand hover:underline">
                    Illustration
                </Link>{' '}
                page. New drawings follow it.
            </p>

            <Group
                title="Failed pictures"
                description="apps/web Image picks one of three files after a URL fails. The default is the wide rectangle. Square is only requested explicitly. apps/wallet Image always uses the square pair unless the caller passes its own fallback URL."
            >
                <Card
                    title="Wide rectangle"
                    file="apps/web/public/image/fallback-light.png, fallback-dark.png"
                    used="Default for apps/web Image: post grids, article images, compose uploads, banners, video thumbnails. The framed picture stays small so it reads as a gap, not as content."
                >
                    <ThemePair
                        light="/ui/placeholders/fallback-light.png"
                        dark="/ui/placeholders/fallback-dark.png"
                        alt="Wide rectangle placeholder"
                    />
                </Card>
                <Card
                    title="Square"
                    file="packages/assets/img-fallback-light.png, img-fallback-dark.png (apps/web/public/image keeps the same pair)"
                    used='apps/web Image fallback="square" (a sport logo URL that fails). Also the default failed image in apps/wallet Image.'
                >
                    <ThemePair
                        light="/ui/placeholders/img-fallback-light.png"
                        dark="/ui/placeholders/img-fallback-dark.png"
                        alt="Square placeholder"
                    />
                </Card>
                <Card
                    title="Mini app cover"
                    file="apps/web/public/image/miniapps-fallback-light.png, miniapps-fallback-dark.png"
                    used="Frame V2 card, passed as fallbackSrc. Shown when the mini app image fails."
                >
                    <ThemePair
                        light="/ui/placeholders/miniapps-fallback-light.png"
                        dark="/ui/placeholders/miniapps-fallback-dark.png"
                        alt="Mini app cover placeholder"
                    />
                </Card>
                <Card
                    title="Prediction event"
                    file="Drawn in PredictionEventImage from packages/assets/firefly-monochrome.svg"
                    used="Replaces the event image on error, on a #f2f2f2 ground in both themes. The same glyph at 15px is the product mark in the post header and next to notification times; those are not placeholders."
                >
                    <span className="flex size-16 items-center justify-center rounded-lg bg-[#f2f2f2]">
                        <Still
                            src="/ui/placeholders/firefly-monochrome.svg"
                            alt="Firefly mark"
                            className="size-8 opacity-60"
                        />
                    </span>
                </Card>
                <Card
                    title="Wallet bet image"
                    file="packages/assets/bet-image-fallback.svg"
                    used="Passed as the fallback URL for bet position, history, and settle images in apps/wallet. The square picture on its light ground, since an img URL cannot follow the theme."
                >
                    <Still
                        src="/ui/placeholders/bet-image-fallback.svg"
                        alt="Bet image fallback"
                        className="size-[72px]"
                    />
                </Card>
            </Group>

            <Group
                title="Avatars"
                description="A missing profile picture is a neutral person on a gray disc. Stamp identicons in edit-profile are swapped for the same drawing. A token or a team with no logo keeps a letter."
            >
                <Card
                    title="Profile avatar"
                    file="apps/web/public/image/firefly-light-avatar.svg, firefly-dark-avatar.svg"
                    used={
                        'Avatar, TraderAvatar, Image fallback="avatar", and the Open Graph fallback. AppKit uses the app icon, not this file.'
                    }
                >
                    <span className="inline-flex overflow-hidden rounded-full">
                        <ThemePair
                            light="/ui/placeholders/firefly-light-avatar.svg"
                            dark="/ui/placeholders/firefly-dark-avatar.svg"
                            alt="Firefly avatar placeholder"
                        />
                    </span>
                </Card>
                <Card
                    title="Edit-profile stamp"
                    file="packages/assets/firefly-avatar-fallback.svg"
                    used="EditProfileAvatar, when the saved picture is a stamp.fyi identicon. The same person as the profile avatar, painted with --color-third on --color-light-bg."
                >
                    <Still
                        src="/ui/placeholders/firefly-avatar-fallback.svg"
                        alt="Stamp avatar fallback"
                        className="size-24"
                    />
                </Card>
                <Card
                    title="Token letter"
                    file="@dimensiondev/ui/TokenIcon"
                    used="Missing token logos. Dark disc, first letter of the name. Sport teams with no logo use a team-color square and a white initial instead (SportTeamAvatar). Wallet address rows keep their gradient disc (FireflyLink)."
                >
                    <span className="flex items-center gap-3">
                        <TokenIcon name="Solana" size={40} disableBadge />
                        <TokenIcon name="Ethereum" size={28} disableBadge />
                    </span>
                </Card>
            </Group>

            <Group
                title="Empty, missing, and broken screens"
                description="An empty list or panel is NoResultsFallback: the drawing, then one message under it. The ghost is the default; a screen passes its own drawing when the moment is specific. These cards are that component at md (120×96). The anonymous composer is a background image, not this component."
            >
                <Card
                    title="Empty list"
                    file="packages/assets/ghost.svg"
                    used="NoResultsFallback, sized by size: lg 160×128, md 120×96, none at sm unless passed (80×64). The same drawing is NotFound, NotFoundView and GhostError, at lg. illustration={false} drops it."
                >
                    <EmptySpot message="No wallets" />
                </Card>
                <Card
                    title="Missing space"
                    file="packages/assets/empty-status.svg"
                    used="TweetSpace, when the space cannot be loaded. sm (80×64)."
                >
                    <EmptySpot illustration={EmptyStatusIcon} message="This space does not exist." />
                </Card>
                <Card
                    title="Anonymous composer"
                    file="apps/web/public/image/ghost-light.png, ghost-dark.png"
                    used="ComposeUI background, centered at 80px, while the draft is anonymous. An incognito hat and glasses, outlined in the same ink as the other spots."
                >
                    <ThemePair
                        light="/ui/placeholders/ghost-light.png"
                        dark="/ui/placeholders/ghost-dark.png"
                        alt="Anonymous composer ghost"
                    />
                </Card>
                <Card
                    title="Wallet empty list"
                    file="apps/wallet/src/assets/firefly-wallet/no-data.svg"
                    used="Passed as the NoResultsFallback icon for wallet send, deposit, and token lists. md (120×96), text-third."
                >
                    <EmptySpot illustration={WalletNoData} message="No data" />
                </Card>
                <Card
                    title="Swap history"
                    file="packages/assets/swap-empty.svg"
                    used="SwapTimeline, as the NoResultsFallback icon when the signed-in history is empty. lg (160×128), text-third."
                >
                    <EmptySpot illustration={SwapEmptyIcon} message="No swap history" />
                </Card>
                <Card
                    title="Bet history"
                    file="packages/assets/bet-history-empty.svg"
                    used="Bet positions, open orders, and history. lg (160×128), or sm (80×64) on the compact history row."
                >
                    <EmptySpot illustration={BetHistoryEmptyIcon} message="No bet history" />
                </Card>
                <Card
                    title="Chat history"
                    file="packages/assets/chat-history-empty.svg"
                    used="ChatHistoryDrawer Chats, Bookmarks and Telegram tabs, when the list is empty (Telegram shows the optional connect action under it). A conversation with the reply still dashed. md (120×96), text-third."
                >
                    <EmptySpot illustration={ChatHistoryEmptyIcon} message="No chats yet" />
                </Card>
                <Card
                    title="Page error"
                    file="packages/assets/radar.svg"
                    used="LoadErrorFallback for a failed page or panel (lg 160×128, md 120×96; sm stays text only). apps/web not-found pages keep the empty inbox. A blank browser window under a magnifier. currentColor, text-third, same tones as the other spots."
                >
                    <EmptySpot illustration={PageErrorIcon} message="Failed to load" />
                </Card>
            </Group>

            <Group
                title="Signed out"
                description="NotLoginFallback picks the picture from the source. Every source gets the same drawing: a profile card waiting to be connected, with the source logo on its corner. Only the color and the logo change. X and Wallet use gray because their button is black or white. Article, DAOs, Prediction, Posts, Notifications, Swap, and Tokens share the wider Firefly scene, where a post card and a chart card sit beside the profile."
            >
                <Card
                    title="Per-network sign-in"
                    file="apps/web/public/image/{farcaster,lens,x,wallet,bsky}-fallback.png"
                    used="NotLoginFallback for that source."
                >
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                        {SIGN_IN.map(([name, src]) => (
                            <span key={name} className="flex flex-col items-center gap-1">
                                <Still src={src} alt={name} className="size-20 object-contain" />
                                <span className="text-[10px] text-third">{name}</span>
                            </span>
                        ))}
                    </div>
                </Card>
                <Card
                    title="Firefly product sign-in"
                    file="apps/web/public/image/firefly-fallback.png"
                    used="NotLoginFallback for posts, predictions, tokens, swap, DAOs, articles, and notifications."
                >
                    <Still
                        src="/ui/placeholders/firefly-fallback.png"
                        alt="Firefly sign-in"
                        className="max-h-36 max-w-full object-contain"
                    />
                </Card>
            </Group>

            <p className="max-w-3xl text-sm text-second">
                apps/web/public/image/polymarket-fallback-image.png and nft-collection-fallback.webp were removed in the
                redesign. Nothing imported them, and a failed prediction or NFT image already uses the pictures above.
            </p>
        </main>
    );
}

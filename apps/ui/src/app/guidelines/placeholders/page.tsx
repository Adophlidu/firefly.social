import { TokenIcon } from '@dimensiondev/ui/TokenIcon';
import type { ReactNode } from 'react';

import { PageHeading } from '#/components/chrome/PageHeading.js';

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

function ThemePair({ light, dark, alt }: { light: string; dark: string; alt: string }) {
    return (
        <div className="flex items-end gap-4">
            <span className="flex flex-col items-center gap-1">
                {/* Catalog copies of product assets. next/image cannot serve this folder. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={light} alt="" className="max-h-28 max-w-44 object-contain" />
                <span className="text-[10px] text-third">Light</span>
            </span>
            <span className="flex flex-col items-center gap-1 rounded-lg bg-[#202020] p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={dark} alt="" className="max-h-28 max-w-44 object-contain" />
                <span className="text-[10px] text-white/50">Dark</span>
            </span>
            <span className="sr-only">{alt}</span>
        </div>
    );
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

            <Group
                title="Failed pictures"
                description="apps/web Image picks one of three files after a URL fails. The default is the wide rectangle. Square is only requested explicitly. apps/wallet Image always uses the square pair unless the caller passes its own fallback URL."
            >
                <Card
                    title="Wide rectangle"
                    file="apps/web/public/image/fallback-light.png, fallback-dark.png"
                    used="Default for apps/web Image: post grids, article images, compose uploads, banners, video thumbnails."
                >
                    <ThemePair
                        light="/ui/placeholders/fallback-light.png"
                        dark="/ui/placeholders/fallback-dark.png"
                        alt="Wide rectangle placeholder"
                    />
                </Card>
                <Card
                    title="Square"
                    file="packages/assets/img-fallback-light.png, img-fallback-dark.png"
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
                    used="Passed as the fallback URL for bet position, history, and settle images in apps/wallet."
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
                description="A missing profile picture uses the firefly circle. Stamp identicons in edit-profile are swapped for a separate drawing of the same character. A token or a team with no logo keeps a letter."
            >
                <Card
                    title="Profile avatar"
                    file="apps/web/public/image/firefly-light-avatar.png, firefly-dark-avatar.png"
                    used={
                        'Avatar, TraderAvatar, Image fallback="avatar", and the Open Graph fallback. Also AppKit\'s icon.'
                    }
                >
                    <ThemePair
                        light="/ui/placeholders/firefly-light-avatar.png"
                        dark="/ui/placeholders/firefly-dark-avatar.png"
                        alt="Firefly avatar placeholder"
                    />
                </Card>
                <Card
                    title="Edit-profile stamp"
                    file="packages/assets/firefly-avatar-fallback.svg"
                    used="EditProfileAvatar, when the saved picture is a stamp.fyi identicon."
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
                description="Lists with nothing to show use the ghost, unless the caller passes its own icon. A few screens use a different drawing for the same kind of moment."
            >
                <Card
                    title="Empty list"
                    file="packages/assets/ghost.svg"
                    used='NoResultsFallback, 200×143 by default and 100×70 at size="sm". The same drawing is NotFound and GhostError, always at 200×143. icon={false} drops it.'
                >
                    <Still src="/ui/placeholders/ghost.svg" alt="Ghost" className="h-auto w-40" />
                </Card>
                <Card
                    title="Missing space"
                    file="packages/assets/empty-status.svg"
                    used="TweetSpace, when the space cannot be loaded. 80×64."
                >
                    <Still src="/ui/placeholders/empty-status.svg" alt="Missing space" className="h-16 w-20" />
                </Card>
                <Card
                    title="Anonymous composer"
                    file="apps/web/public/image/ghost-light.png, ghost-dark.png"
                    used="ComposeUI background, centered at 80px, while the draft is anonymous."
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
                    used="Passed as the NoResultsFallback icon for wallet send, deposit, and token lists. 88px."
                >
                    <Still src="/ui/placeholders/wallet-no-data.svg" alt="Wallet empty" className="size-[88px]" />
                </Card>
                <Card
                    title="Swap history"
                    file="packages/assets/swap-empty.svg"
                    used="SwapTimeline, as the NoResultsFallback icon when the signed-in history is empty."
                >
                    <Still src="/ui/placeholders/swap-empty.svg" alt="Swap empty" className="h-[108px] w-[100px]" />
                </Card>
                <Card
                    title="Bet history"
                    file="packages/assets/bet-history-empty.svg"
                    used="Bet positions, open orders, and history. 160×128, or 80×64 on the compact history row."
                >
                    <Still src="/ui/placeholders/bet-history-empty.svg" alt="Bet history empty" className="h-24 w-32" />
                </Card>
                <Card
                    title="Page error"
                    file="packages/assets/radar.png"
                    used="apps/web NotFoundView and ErrorHandler, and apps/wallet BaseNotFound. 200×106."
                >
                    <Still src="/ui/placeholders/radar.png" alt="Radar" className="h-[106px] w-[200px]" />
                </Card>
            </Group>

            <Group
                title="Signed out"
                description="NotLoginFallback picks the picture from the source. Farcaster, Lens, X, Wallet, and Bluesky each have their own. Article, DAOs, Prediction, Posts, Notifications, Swap, and Tokens share the Firefly scene. The button color still follows the source."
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

            <Group
                title="Not referenced"
                description="These files are in the repo and nothing imports them. Listed so a redesign can keep or drop them on purpose."
            >
                <Card
                    title="Polymarket fallback"
                    file="apps/web/public/image/polymarket-fallback-image.png"
                    used="No imports. Prediction events draw the gray box above instead."
                >
                    <Still
                        src="/ui/placeholders/polymarket-fallback-image.png"
                        alt="Unused Polymarket fallback"
                        className="size-16 object-contain"
                    />
                </Card>
                <Card
                    title="NFT collection fallback"
                    file="apps/web/public/image/nft-collection-fallback.webp"
                    used="No imports."
                >
                    <Still
                        src="/ui/placeholders/nft-collection-fallback.webp"
                        alt="Unused NFT collection fallback"
                        className="max-h-36 max-w-full object-contain"
                    />
                </Card>
            </Group>
        </main>
    );
}

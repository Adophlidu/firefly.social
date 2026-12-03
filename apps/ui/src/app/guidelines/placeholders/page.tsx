import BetHistoryEmptyIcon from '@dimensiondev/assets/bet-history-empty.svg';
import ChatHistoryEmptyIcon from '@dimensiondev/assets/chat-history-empty.svg';
import EmptyStatusIcon from '@dimensiondev/assets/empty-status.svg';
import GhostAnonymousIcon from '@dimensiondev/assets/ghost-anonymous.svg';
import ProtectedIcon from '@dimensiondev/assets/protected.svg';
import PageErrorIcon from '@dimensiondev/assets/radar.svg';
import SuspendedIcon from '@dimensiondev/assets/suspended.svg';
import SwapEmptyIcon from '@dimensiondev/assets/swap-empty.svg';
import WalletEmptyIcon from '@dimensiondev/assets/wallet-empty.svg';
import { Source } from '@dimensiondev/enums';
import {
    FALLBACK_AVATAR_DARK,
    FALLBACK_AVATAR_LIGHT,
    FALLBACK_MINIAPP_DARK,
    FALLBACK_MINIAPP_LIGHT,
    FALLBACK_RECTANGLE_DARK,
    FALLBACK_RECTANGLE_LIGHT,
    FALLBACK_SQUARE_DARK,
    FALLBACK_SQUARE_LIGHT,
} from '@dimensiondev/ui/fallbackImages';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { NotLoginIllustration } from '@dimensiondev/ui/NotLoginFallback';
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

/** Shows the data URI for the active theme; the app's theme toggle switches between them. */
function ThemePair({ light, dark, alt }: { light: string; dark: string; alt: string }) {
    return (
        <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={light} alt={alt} className="max-h-28 max-w-44 object-contain dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dark} alt={alt} className="hidden max-h-28 max-w-44 object-contain dark:block" />
        </>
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
    ['Farcaster', Source.Farcaster],
    ['Lens', Source.Lens],
    ['X', Source.Twitter],
    ['Wallet', Source.Wallet],
    ['Bluesky', Source.Bsky],
] as const;

export default function PlaceholdersPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            <PageHeading
                title="Placeholders"
                description="Every picture the product shows when an image fails or a screen has nothing to display. Loading is a skeleton or a spinner, not one of these. Each card renders the live source asset directly."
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
                description="apps/web Image picks one of three data URIs from @dimensiondev/ui/fallbackImages after a URL fails. The default is the wide rectangle. Square is requested explicitly in apps/web (including prediction events) and is the default in apps/wallet Image."
            >
                <Card
                    title="Wide rectangle"
                    file="@dimensiondev/ui/fallbackImages (FALLBACK_RECTANGLE_LIGHT / DARK)"
                    used="Default for apps/web Image: post grids, article images, compose uploads, banners, video thumbnails, and Frame V1 cards. The monochrome Firefly mark stays small so it reads as a gap, not as content."
                >
                    <ThemePair
                        light={FALLBACK_RECTANGLE_LIGHT}
                        dark={FALLBACK_RECTANGLE_DARK}
                        alt="Wide rectangle placeholder"
                    />
                </Card>
                <Card
                    title="Square"
                    file="@dimensiondev/ui/fallbackImages (FALLBACK_SQUARE_LIGHT / DARK); apps/web/public/image/fallback-square-light.svg for OG"
                    used='apps/web Image fallback="square" (PredictionEventImage, sport logos), non-person OG fallbacks (tokens, coins, channels, prediction events), and the default failed image in apps/wallet Image.'
                >
                    <ThemePair light={FALLBACK_SQUARE_LIGHT} dark={FALLBACK_SQUARE_DARK} alt="Square placeholder" />
                </Card>
                <Card
                    title="Mini app cover"
                    file="@dimensiondev/ui/fallbackImages (FALLBACK_MINIAPP_LIGHT / DARK)"
                    used="Frame V2 card, passed as fallbackSrc. Shown when the mini app image fails."
                >
                    <ThemePair
                        light={FALLBACK_MINIAPP_LIGHT}
                        dark={FALLBACK_MINIAPP_DARK}
                        alt="Mini app cover placeholder"
                    />
                </Card>
            </Group>

            <Group
                title="Avatars"
                description="A missing profile picture is a neutral person on a gray disc. Stamp identicons in edit-profile are swapped for the same drawing. A token or a team with no logo keeps a letter."
            >
                <Card
                    title="Profile avatar"
                    file="@dimensiondev/ui/fallbackImages (FALLBACK_AVATAR_LIGHT / DARK); apps/web/public/image/firefly-light-avatar.svg for OG"
                    used={
                        'Avatar, EditProfileAvatar (when the saved picture is a stamp identicon), TraderAvatar, Image fallback="avatar", and person Open Graph fallbacks. AppKit uses the app icon, not this file.'
                    }
                >
                    <span className="inline-flex overflow-hidden rounded-full">
                        <ThemePair
                            light={FALLBACK_AVATAR_LIGHT}
                            dark={FALLBACK_AVATAR_DARK}
                            alt="Firefly avatar placeholder"
                        />
                    </span>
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
                description="An empty list or panel is NoResultsFallback: the drawing, then one message under it. The ghost is the default; a screen passes its own drawing when the moment is specific. These cards are that component at md (120×96). The anonymous composer is a centered watermark, not this component."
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
                    file="packages/assets/ghost-anonymous.svg"
                    used="ComposeUI watermark, centered at 80px in text-third while the draft is anonymous. An incognito hat and glasses, outlined in the same ink as the other spots. The title under the drawing is only for this specimen; the product watermark has no text."
                >
                    <div className="flex flex-col items-center text-center text-second">
                        <GhostAnonymousIcon
                            width={80}
                            height={80}
                            className="shrink-0 text-illustration opacity-illustration"
                            aria-hidden
                        />
                        <div className="mt-3 text-sm font-bold">Anonymous</div>
                    </div>
                </Card>
                <Card
                    title="Wallet empty list"
                    file="packages/assets/wallet-empty.svg"
                    used="Passed as the NoResultsFallback illustration for wallet send, deposit, and token lists. md (120×96), text-third."
                >
                    <EmptySpot illustration={WalletEmptyIcon} message="No data" />
                </Card>
                <Card
                    title="Swap history"
                    file="packages/assets/swap-empty.svg"
                    used="SwapTimeline, as the NoResultsFallback illustration when the signed-in history is empty. lg (160×128), text-third."
                >
                    <EmptySpot illustration={SwapEmptyIcon} message="No swap history" />
                </Card>
                <Card
                    title="Bet history"
                    file="packages/assets/bet-history-empty.svg"
                    used="Bet positions, open orders, and history. md (120×96), text-third."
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
                    title="Protected account"
                    file="packages/assets/protected.svg"
                    used="Profile feed, replies, and media lists when the account's posts are protected. lg (160×128), text-third."
                >
                    <EmptySpot illustration={ProtectedIcon} message="These posts are protected" />
                </Card>
                <Card
                    title="Suspended account"
                    file="packages/assets/suspended.svg"
                    used="SuspendedAccountFallback when a profile is suspended. lg (160×128), text-third."
                >
                    <EmptySpot illustration={SuspendedIcon} message="Suspended" />
                </Card>
                <Card
                    title="Page error"
                    file="packages/assets/radar.svg"
                    used="LoadErrorFallback for a failed page or panel across web, wallet, and chat (lg 160×128, md 120×96; sm stays text only). apps/web not-found pages keep the empty inbox. A blank browser window under a magnifier. currentColor, text-third, same tones as the other spots."
                >
                    <EmptySpot illustration={PageErrorIcon} message="Failed to load" />
                </Card>
            </Group>

            <Group
                title="Signed out"
                description="NotLoginFallback renders NotLoginIllustration for the source. Every source gets the same drawing: a profile card waiting to be connected, with the source logo on its corner. Only the color and the logo change. X and Wallet use gray because their button is black or white. Article, DAOs, Prediction, Posts, Notifications, Swap, and Tokens share the wider Firefly scene, where a post card and a chart card sit beside the profile."
            >
                <Card
                    title="Per-network sign-in"
                    file="@dimensiondev/ui/NotLoginFallback (NotLoginIllustration)"
                    used="NotLoginFallback for that source."
                >
                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                        {SIGN_IN.map(([name, source]) => (
                            <span key={name} className="flex flex-col items-center gap-1">
                                <NotLoginIllustration source={source} className="size-20" />
                                <span className="text-[10px] text-third">{name}</span>
                            </span>
                        ))}
                    </div>
                </Card>
                <Card
                    title="Firefly product sign-in"
                    file="@dimensiondev/ui/NotLoginFallback (NotLoginIllustration)"
                    used="NotLoginFallback for posts, predictions, tokens, swap, DAOs, articles, and notifications."
                >
                    <NotLoginIllustration
                        source={Source.Posts}
                        className="aspect-[302/208] max-h-36 w-auto max-w-full"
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

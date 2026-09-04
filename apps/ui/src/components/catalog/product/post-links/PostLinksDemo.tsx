'use client';

import SwapIcon from '@dimensiondev/assets/swap.svg';
import type { FootnoteLinkLinkProps } from '@dimensiondev/ui/FootnoteLink';
import { FrameCard } from '@dimensiondev/ui/post-links/FrameCard';
import { MiniAppCard } from '@dimensiondev/ui/post-links/MiniAppCard';
import { OpenGraphCard, type OpenGraphCardLinkProps } from '@dimensiondev/ui/post-links/OpenGraphCard';
import {
    SpaceCard,
    type SpaceCardLinkProps,
    SpaceCardLoading,
    SpaceCardShell,
} from '@dimensiondev/ui/post-links/SpaceCard';
import { TokenEmbedCard, type TokenEmbedCardLinkProps } from '@dimensiondev/ui/post-links/TokenEmbedCard';
import type { PureLinkLinkProps } from '@dimensiondev/ui/PureLink';
import { classNames } from '@dimensiondev/utils/classNames';
import { renderShrankPrice } from '@dimensiondev/utils/formatPrice';
import { memo, type ReactNode, useState } from 'react';

import {
    FRAME_V1,
    MINI_APP,
    MINI_APP_MANIFEST,
    OG_LARGE,
    OG_NO_IMAGE,
    OG_SMALL,
} from '#/components/catalog/product/post-links/postLinksFixtures.js';

/** A plain anchor standing in for the app's Next.js link shim. */
function DemoLink(
    props: OpenGraphCardLinkProps &
        PureLinkLinkProps &
        FootnoteLinkLinkProps &
        SpaceCardLinkProps &
        TokenEmbedCardLinkProps,
) {
    return <a {...props} />;
}

const DEMO_TOKEN_ICON = (
    <span className="flex size-[30px] items-center justify-center rounded-full bg-highlight text-xs font-bold text-white">
        F
    </span>
);

const DEMO_SPARKLINE = (
    <svg viewBox="0 0 120 40" className="size-full" preserveAspectRatio="none" aria-hidden>
        <polyline
            points="0,30 20,24 40,28 60,14 80,18 100,6 120,10"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="text-success"
        />
    </svg>
);

/** Stand-in for the app's `<SwapButton>`; mirrors its live fill + icon so the card reads true. */
const DEMO_SWAP_BUTTON = (
    <button
        type="button"
        className="ml-auto flex shrink-0 grow-0 flex-row-reverse gap-1 rounded-full bg-main px-3 py-2 text-medium leading-4 text-primaryBottom"
    >
        <SwapIcon width={16} height={16} />
        Swap
    </button>
);

interface DemoPost {
    name: string;
    handle: string;
    time: string;
    avatar: string;
    text: ReactNode;
    embed: ReactNode;
}

const PostShell = memo(function PostShell({ post }: { post: DemoPost }) {
    return (
        <article className="border-b border-secondaryLine px-4 py-3 last:border-b-0">
            <div className="flex gap-3">
                <img
                    src={post.avatar}
                    alt=""
                    className="size-10 shrink-0 rounded-full"
                    width={40}
                    height={40}
                    loading="lazy"
                />
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 text-[15px] leading-5">
                        <span className="truncate font-semibold text-main">{post.name}</span>
                        <span className="truncate text-second">@{post.handle}</span>
                        <span className="text-second">·</span>
                        <span className="shrink-0 text-second">{post.time}</span>
                    </div>
                    {post.text ? (
                        <p className="mt-0.5 whitespace-pre-wrap text-[15px] leading-5 text-main">{post.text}</p>
                    ) : null}
                    <div className="mt-1">{post.embed}</div>
                </div>
            </div>
        </article>
    );
});

function useBriefLoading() {
    const [loading, setLoading] = useState(false);
    return {
        loading,
        trigger: () => {
            setLoading(true);
            setTimeout(() => setLoading(false), 1200);
        },
    };
}

/** Real avatars via Firefly's stamp service — falls back to a deterministic
 *  gradient for handles it can't resolve, so the timeline still reads cleanly. */
const avatarURL = (handle: string) => `https://stamp.firefly.land/avatar/${handle}?s=160`;

const AV_1 = avatarURL('vitalik.eth');
const AV_2 = avatarURL('dwr.eth');
const AV_3 = avatarURL('yoink');
const AV_4 = avatarURL('neynar');
const AV_5 = avatarURL('firefly.eth');
const AV_6 = avatarURL('frameswin');

export const OpenGraphCardDemo = memo(function OpenGraphCardDemo() {
    return (
        <div className="flex w-full max-w-[480px] flex-col gap-4">
            <OpenGraphCard og={OG_LARGE} LinkComponent={DemoLink} />
            <OpenGraphCard og={OG_SMALL} LinkComponent={DemoLink} />
            <OpenGraphCard og={OG_NO_IMAGE} LinkComponent={DemoLink} />
        </div>
    );
});

export const MiniAppCardDemo = memo(function MiniAppCardDemo() {
    const [hidden, setHidden] = useState(false);
    const [loading, setLoading] = useState(false);
    const [opened, setOpened] = useState(0);

    return (
        <div className="w-full max-w-[480px]">
            <div className="mb-3 flex flex-wrap gap-1.5 text-xs">
                <button
                    type="button"
                    onClick={() => setHidden((value) => !value)}
                    aria-pressed={hidden}
                    className={classNames(
                        'rounded-full px-2.5 py-1 font-medium transition-colors',
                        hidden ? 'bg-main text-bg' : 'border border-secondaryLine text-second',
                    )}
                >
                    primaryButton.hidden
                </button>
                <button
                    type="button"
                    onClick={() => setLoading((value) => !value)}
                    aria-pressed={loading}
                    className={classNames(
                        'rounded-full px-2.5 py-1 font-medium transition-colors',
                        loading ? 'bg-main text-bg' : 'border border-secondaryLine text-second',
                    )}
                >
                    primaryButton.loading
                </button>
            </div>
            <div className="flex flex-col gap-4">
                <MiniAppCard
                    frame={MINI_APP}
                    primaryButton={{ hidden, loading }}
                    onOpen={() => setOpened((count) => count + 1)}
                    LinkComponent={DemoLink}
                />
                <MiniAppCard
                    frame={MINI_APP_MANIFEST}
                    onOpen={() => setOpened((count) => count + 1)}
                    LinkComponent={DemoLink}
                />
            </div>
            <p className="mt-2 text-xs text-third">
                opened <span className="text-second">{opened}</span> time(s)
            </p>
        </div>
    );
});

export const FrameCardDemo = memo(function FrameCardDemo() {
    const { loading, trigger } = useBriefLoading();
    const [readonly, setReadonly] = useState(false);
    const [lastPress, setLastPress] = useState('none');

    return (
        <div className="w-full max-w-[480px]">
            <button
                type="button"
                onClick={() => setReadonly((value) => !value)}
                aria-pressed={readonly}
                className={classNames(
                    'mb-3 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                    readonly ? 'bg-main text-bg' : 'border border-secondaryLine text-second',
                )}
            >
                readonly
            </button>
            <FrameCard
                frame={FRAME_V1}
                loading={loading}
                readonly={readonly}
                LinkComponent={DemoLink}
                onButtonClick={(button, input) => {
                    setLastPress(input ? `${button.text} · "${input}"` : button.text);
                    trigger();
                }}
            />
            <p className="mt-2 text-xs text-third">
                last press: <span className="text-second">{lastPress}</span>
            </p>
        </div>
    );
});

export const SpaceCardDemo = memo(function SpaceCardDemo() {
    return (
        <div className="flex w-full max-w-[480px] flex-col gap-4">
            <SpaceCard
                href="https://x.com/i/spaces/1abc"
                title="Building on Farcaster — live Q&A with the Firefly team"
                tags={[{ label: 'Live' }, { label: '1,204 listening' }]}
                host={{
                    name: 'vitalik.eth',
                    avatar: <img src={AV_1} alt="" className="size-full rounded-full" loading="lazy" />,
                }}
                LinkComponent={DemoLink}
            />
            <SpaceCard
                href="https://x.com/i/spaces/2abc"
                title="Weekly protocol sync"
                tags={[{ label: 'Today at 18:00' }]}
                LinkComponent={DemoLink}
            />
            <SpaceCard
                href="https://x.com/i/spaces/3abc"
                title="Retro: what shipped this cycle"
                tags={[{ label: 'Ended on Feb 21' }, { label: '842 turned in' }]}
                host={{
                    name: 'firefly.eth',
                    avatar: <img src={AV_5} alt="" className="size-full rounded-full" loading="lazy" />,
                }}
                LinkComponent={DemoLink}
            />
            <SpaceCardLoading />
            <SpaceCardShell>
                <p className="text-[13px] font-semibold leading-6">This space does not exist.</p>
            </SpaceCardShell>
        </div>
    );
});

export const TokenEmbedCardDemo = memo(function TokenEmbedCardDemo() {
    return (
        <div className="flex w-full max-w-[480px] flex-col gap-4">
            <TokenEmbedCard
                symbol="degen"
                tokenPageUrl="#"
                address="0x4ed4e862860bed51a9570b96d89af5e1b0efefed"
                addressLabel="0x4e…efed"
                marketCap="$312.4M"
                rank={148}
                changePercent={4.62}
                price={renderShrankPrice('0.0{4}1234')}
                isUp
                icon={DEMO_TOKEN_ICON}
                chart={DEMO_SPARKLINE}
                swapButton={DEMO_SWAP_BUTTON}
                LinkComponent={DemoLink}
            />
            <TokenEmbedCard
                symbol="usdc"
                tokenPageUrl="#"
                address="0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48"
                addressLabel="0xa0…eb48"
                changePercent={-0.13}
                price={renderShrankPrice('1.00')}
                isUp={false}
                icon={DEMO_TOKEN_ICON}
                chart={DEMO_SPARKLINE}
                LinkComponent={DemoLink}
            />
            <TokenEmbedCard
                symbol="pepe"
                tokenPageUrl="#"
                address="0x6982508145454ce325ddbe47a25d4ec3d2311933"
                addressLabel="0x69…1933"
                marketCap="$1.8B"
                price={renderShrankPrice('0.0{5}812')}
                isChartLoading
                icon={DEMO_TOKEN_ICON}
                chart={DEMO_SPARKLINE}
                LinkComponent={DemoLink}
            />
        </div>
    );
});

export const PostLinksTimelineDemo = memo(function PostLinksTimelineDemo() {
    const [opened, setOpened] = useState(0);
    const { loading, trigger } = useBriefLoading();

    const posts: DemoPost[] = [
        {
            name: 'vitalik.eth',
            handle: 'vitalik',
            time: '2h',
            avatar: AV_1,
            text: 'New post on the promise and challenges of crypto + AI 👇',
            embed: <OpenGraphCard og={OG_LARGE} LinkComponent={DemoLink} />,
        },
        {
            name: 'Dan Romero',
            handle: 'dwr.eth',
            time: '4h',
            avatar: AV_2,
            text: 'Snapchain migration notes for app developers.',
            embed: <OpenGraphCard og={OG_SMALL} LinkComponent={DemoLink} />,
        },
        {
            name: 'Yoink',
            handle: 'yoink',
            time: '6h',
            avatar: AV_3,
            text: 'Grab the flag before the timer runs out.',
            embed: (
                <MiniAppCard
                    frame={MINI_APP}
                    primaryButton={null}
                    onOpen={() => setOpened((count) => count + 1)}
                    LinkComponent={DemoLink}
                />
            ),
        },
        {
            name: 'Neynar',
            handle: 'neynar',
            time: '8h',
            avatar: AV_4,
            text: 'Weekly poll — where are you shipping first?',
            embed: (
                <FrameCard
                    frame={FRAME_V1}
                    loading={loading}
                    LinkComponent={DemoLink}
                    onButtonClick={() => trigger()}
                />
            ),
        },
        {
            name: 'Frames Win',
            handle: 'frameswin',
            time: '10h',
            avatar: AV_6,
            text: 'Try the new mini app — manifest-driven, no image tag needed.',
            embed: (
                <MiniAppCard
                    frame={MINI_APP_MANIFEST}
                    onOpen={() => setOpened((count) => count + 1)}
                    LinkComponent={DemoLink}
                />
            ),
        },
        {
            name: 'Firefly',
            handle: 'firefly',
            time: '12h',
            avatar: AV_5,
            text: 'How post-link classification works — full writeup on the blog.',
            embed: <OpenGraphCard og={OG_NO_IMAGE} LinkComponent={DemoLink} />,
        },
    ];

    return (
        <div className="w-full max-w-[480px] overflow-hidden rounded-2xl border border-secondaryLine bg-bg">
            {posts.map((post) => (
                <PostShell key={post.handle + post.time} post={post} />
            ))}
        </div>
    );
});

'use client';

import type { FootnoteLinkLinkProps } from '@dimensiondev/ui/FootnoteLink';
import { FrameCard } from '@dimensiondev/ui/post-links/FrameCard';
import { MiniAppCard } from '@dimensiondev/ui/post-links/MiniAppCard';
import { OpenGraphCard, type OpenGraphCardLinkProps } from '@dimensiondev/ui/post-links/OpenGraphCard';
import type { PureLinkLinkProps } from '@dimensiondev/ui/PureLink';
import { classNames } from '@dimensiondev/utils/classNames';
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
function DemoLink(props: OpenGraphCardLinkProps & PureLinkLinkProps & FootnoteLinkLinkProps) {
    return <a {...props} />;
}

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
                        hidden ? 'bg-main text-bg' : 'border border-line text-second',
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
                        loading ? 'bg-main text-bg' : 'border border-line text-second',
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
                    readonly ? 'bg-main text-bg' : 'border border-line text-second',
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

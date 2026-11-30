'use client';

import BskyFillIcon from '@dimensiondev/assets/bsky-fill.svg';
import FarcasterFillIcon from '@dimensiondev/assets/farcaster-fill.svg';
import FireflyMonochromeIcon from '@dimensiondev/assets/firefly-monochrome.svg';
import LensFillIcon from '@dimensiondev/assets/lens-fill.svg';
import XFillIcon from '@dimensiondev/assets/x-fill.svg';
import { type LoginFallbackSource, Source } from '@dimensiondev/enums';
import { WalletIcon } from '@dimensiondev/icons/WalletIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { cn } from '@dimensiondev/utils/cn';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, type ReactNode, useId } from 'react';

interface SceneSpec {
    color: string;
    wide?: boolean;
    badge: ReactNode;
    decorations: ReactNode;
}

const FIREFLY_SCENE: SceneSpec = {
    color: '#ad7bff',
    wide: true,
    badge: <FireflyMonochromeIcon x={143} y={33} width={18} height={18} className="text-white" />,
    decorations: (
        <>
            <path d="M42 31v10M37 36h10" stroke="#ad7bff" strokeWidth={2} strokeLinecap="round" />
            <circle cx={262} cy={30} r={3} stroke="#ad7bff" strokeWidth={2} />
            <circle cx={150} cy={190} r={2.5} fill="#ad7bff" />
            <circle cx={286} cy={186} r={1.5} fill="#ad7bff" />
        </>
    ),
};

const resolveScene = createLookupTableResolver<LoginFallbackSource, SceneSpec>(
    {
        [Source.Farcaster]: {
            color: '#8a63d2',
            badge: <FarcasterFillIcon x={143} y={33} width={18} height={18} className="text-white" />,
            decorations: (
                <>
                    <path d="M22 41v10M17 46h10" stroke="#8a63d2" strokeWidth={2} strokeLinecap="round" />
                    <circle cx={180} cy={148} r={3} stroke="#8a63d2" strokeWidth={2} />
                    <circle cx={112} cy={184} r={2} fill="#8a63d2" />
                </>
            ),
        },
        [Source.Lens]: {
            color: '#7ac41e',
            badge: <LensFillIcon x={143} y={33} width={18} height={18} className="text-white" />,
            decorations: (
                <>
                    <circle cx={24} cy={36} r={4} stroke="#7ac41e" strokeWidth={2} />
                    <path d="M182 94v8M178 98h8" stroke="#7ac41e" strokeWidth={2} strokeLinecap="round" />
                    <circle cx={26} cy={160} r={2.5} fill="#7ac41e" />
                </>
            ),
        },
        [Source.Twitter]: {
            color: '#8c8c8c',
            badge: <XFillIcon x={144} y={34} width={16} height={16} className="text-white" />,
            decorations: (
                <>
                    <circle cx={90} cy={18} r={2.5} fill="#8c8c8c" />
                    <circle cx={20} cy={120} r={3} stroke="#8c8c8c" strokeWidth={2} />
                    <path d="M178 168v8M174 172h8" stroke="#8c8c8c" strokeWidth={2} strokeLinecap="round" />
                </>
            ),
        },
        [Source.Wallet]: {
            color: '#8c8c8c',
            badge: <WalletIcon x={142} y={32} width={20} height={20} className="text-white" />,
            decorations: (
                <>
                    <circle cx={24} cy={70} r={3} stroke="#8c8c8c" strokeWidth={2} />
                    <path d="M182 82v8M178 86h8" stroke="#8c8c8c" strokeWidth={2} strokeLinecap="round" />
                    <circle cx={20} cy={172} r={1.5} fill="#8c8c8c" />
                    <circle cx={62} cy={184} r={2} fill="#8c8c8c" />
                </>
            ),
        },
        [Source.Bsky]: {
            color: '#0a7aff',
            badge: <BskyFillIcon x={143.5} y={33} width={17} height={18} className="text-white" />,
            decorations: (
                <>
                    <circle cx={100} cy={18} r={3} stroke="#0a7aff" strokeWidth={2} />
                    <circle cx={182} cy={122} r={2} fill="#0a7aff" />
                    <path d="M22 145v10M17 150h10" stroke="#0a7aff" strokeWidth={2} strokeLinecap="round" />
                </>
            ),
        },
        [Source.Article]: FIREFLY_SCENE,
        [Source.DAOs]: FIREFLY_SCENE,
        [Source.Prediction]: FIREFLY_SCENE,
        [Source.Tokens]: FIREFLY_SCENE,
        [Source.Posts]: FIREFLY_SCENE,
        [Source.Notifications]: FIREFLY_SCENE,
        [Source.Swap]: FIREFLY_SCENE,
    },
    FIREFLY_SCENE,
);

export interface NotLoginIllustrationProps {
    source: LoginFallbackSource;
    label?: string;
    className?: string;
}

export const NotLoginIllustration = memo<NotLoginIllustrationProps>(function NotLoginIllustration({
    source,
    label,
    className,
}) {
    const clipId = useId();
    const scene = resolveScene(source);
    const { color, wide } = scene;
    const width = wide ? 302 : 200;
    const height = wide ? 208 : 200;

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            fill="none"
            className={className}
            role={label ? 'img' : undefined}
            aria-label={label}
            aria-hidden={label ? undefined : true}
        >
            <defs>
                <clipPath id={clipId}>
                    <circle cx={100} cy={78} r={20} />
                </clipPath>
            </defs>
            {wide ? (
                <>
                    {/* Group opacity keeps the border one tone over the fill (0.15 × 0.4 = 0.06). */}
                    <g opacity={0.4}>
                        <rect
                            x={14}
                            y={69}
                            width={68}
                            height={98}
                            rx={12}
                            fill={color}
                            fillOpacity={0.15}
                            stroke={color}
                            strokeWidth={2}
                        />
                    </g>
                    <circle cx={31} cy={86} r={7} fill={color} fillOpacity={0.25} />
                    <rect x={43} y={82} width={26} height={6} rx={3} fill={color} fillOpacity={0.25} />
                    <rect x={25} y={102} width={46} height={34} rx={6} fill={color} fillOpacity={0.16} />
                    <rect x={25} y={144} width={40} height={6} rx={3} fill={color} fillOpacity={0.2} />
                    {/* Group opacity keeps the border one tone over the fill (0.15 × 0.4 = 0.06). */}
                    <g opacity={0.4}>
                        <rect
                            x={220}
                            y={69}
                            width={68}
                            height={98}
                            rx={12}
                            fill={color}
                            fillOpacity={0.15}
                            stroke={color}
                            strokeWidth={2}
                        />
                    </g>
                    <rect x={231} y={82} width={30} height={6} rx={3} fill={color} fillOpacity={0.25} />
                    <path
                        d="M231 138l12-12 9 6 22-20"
                        stroke={color}
                        strokeOpacity={0.5}
                        strokeWidth={2}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                    <rect x={231} y={148} width={24} height={8} rx={4} fill={color} fillOpacity={0.25} />
                    <rect x={259} y={148} width={18} height={8} rx={4} fill={color} fillOpacity={0.16} />
                </>
            ) : null}
            <g transform={wide ? 'translate(51 4)' : undefined}>
                <rect
                    x={41}
                    y={35}
                    width={118}
                    height={130}
                    rx={16}
                    fill={color}
                    fillOpacity={0.08}
                    stroke={color}
                    strokeWidth={2}
                />
                <circle cx={100} cy={78} r={20} fill={color} fillOpacity={0.2} />
                <g clipPath={`url(#${clipId})`} fill={color} fillOpacity={0.55}>
                    <circle cx={100} cy={74} r={7} />
                    <circle cx={100} cy={100} r={16} />
                </g>
                <rect x={70} y={110} width={60} height={8} rx={4} fill={color} fillOpacity={0.3} />
                <rect x={80} y={124} width={40} height={6} rx={3} fill={color} fillOpacity={0.2} />
                <rect x={64} y={140} width={72} height={16} rx={8} fill={color} />
                <circle cx={152} cy={42} r={18} fill={color} />
                {scene.badge}
            </g>
            <g opacity={0.5}>{scene.decorations}</g>
        </svg>
    );
});

const MAIN_CONNECT_BUTTON = 'text-main ring-main hover:bg-main/20 hover:shadow-[rgba(101,119,134,0.20)]';

// `#AD7BFF33` is already ~20% alpha; a second `/20` dropped the hover to ~4%.
const FIREFLY_CONNECT_BUTTON =
    'text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF]/20';

const NOT_SOCIAL_SOURCES: LoginFallbackSource[] = [
    Source.Article,
    Source.DAOs,
    Source.Prediction,
    Source.Posts,
    Source.Notifications,
    Source.Swap,
    Source.Tokens,
];

const WIDE_CONNECT_SOURCES: readonly LoginFallbackSource[] = [
    Source.Twitter,
    Source.Wallet,
    Source.Bsky,
    ...NOT_SOCIAL_SOURCES,
];

const resolveConnectButtonClass = createLookupTableResolver<LoginFallbackSource, string>(
    {
        [Source.Lens]:
            'text-lensPrimary ring-lensPrimary hover:bg-[rgba(154,227,42,0.20)] hover:shadow-[0_0_16px_0_rgba(101,119,134,0.20)]',
        [Source.Farcaster]:
            'text-farcasterPrimary ring-farcasterPrimary hover:bg-fireflyBrand/20 hover:shadow-[0_0_16px_0_rgba(101,119,134,0.20)]',
        [Source.Twitter]: MAIN_CONNECT_BUTTON,
        [Source.Wallet]: MAIN_CONNECT_BUTTON,
        [Source.Bsky]:
            'text-[#0A7AFF] ring-[#0A7AFF] hover:bg-[#1C68F333] hover:shadow-[0_0_16px_0_rgba(101,119,134,0.20)]',
        [Source.Article]: FIREFLY_CONNECT_BUTTON,
        [Source.DAOs]: FIREFLY_CONNECT_BUTTON,
        [Source.Prediction]: FIREFLY_CONNECT_BUTTON,
        [Source.Posts]: FIREFLY_CONNECT_BUTTON,
        [Source.Notifications]: FIREFLY_CONNECT_BUTTON,
        [Source.Swap]: FIREFLY_CONNECT_BUTTON,
        [Source.Tokens]: FIREFLY_CONNECT_BUTTON,
    },
    '',
);

export interface NotLoginFallbackProps extends HTMLProps<HTMLDivElement> {
    source: LoginFallbackSource;
    /** Display name of the source, e.g. "X", "Lens" — used in the copy and aria labels. */
    sourceName: string;
    message?: ReactNode;
    /** Whether a sign-in attempt is in progress (X only); disables the button and swaps the label. */
    connecting?: boolean;
    /** Overrides the button label, e.g. when the visitor is already signed in. */
    actionLabel?: ReactNode;
    /** Invoked when the user clicks the connect/sign-in button. */
    onAction: () => void;
}

export const NotLoginFallback = memo<NotLoginFallbackProps>(function NotLoginFallback({
    source,
    sourceName,
    message,
    connecting = false,
    actionLabel,
    onAction,
    className,
    ...rest
}) {
    const isNotSocialSource = NOT_SOCIAL_SOURCES.includes(source);
    const isWallet = source === Source.Wallet;
    const isTwitter = source === Source.Twitter;

    return (
        <div
            {...rest}
            className={cn('flex grow flex-col items-center justify-start space-y-9 pt-[12vh] pb-12', className)}
        >
            <NotLoginIllustration source={source} label={`${sourceName} login`} />
            <span className="text-secondary px-6 text-center text-base leading-3.5">
                {message ??
                    (isNotSocialSource ? (
                        <span className="block leading-tight">
                            <Trans>One account for posts, tokens, DAOs, and predictions</Trans>
                        </span>
                    ) : isTwitter ? (
                        <Trans>Your sign-in process was interrupted, please try again</Trans>
                    ) : (
                        <Trans>You need to connect your {sourceName} account to use this feature.</Trans>
                    ))}
            </span>
            <ClickableButton
                className={cn(
                    'rounded-[10px] bg-transparent px-5 py-3.5 text-sm font-bold shadow-sm ring-1 ring-inset',
                    { 'w-[203px]': WIDE_CONNECT_SOURCES.includes(source) },
                    source ? resolveConnectButtonClass(source) : undefined,
                )}
                disabled={connecting}
                onClick={onAction}
                aria-label={
                    actionLabel
                        ? undefined
                        : isWallet
                          ? 'Connect Wallet'
                          : isNotSocialSource || isTwitter
                            ? 'Sign In'
                            : connecting
                              ? 'Connecting'
                              : `Connect to ${sourceName}`
                }
            >
                {actionLabel ? (
                    actionLabel
                ) : isWallet ? (
                    <Trans>Connect Wallet</Trans>
                ) : isNotSocialSource || isTwitter ? (
                    <Trans>Sign In</Trans>
                ) : connecting ? (
                    <Trans>Connecting...</Trans>
                ) : (
                    <Trans>Connect to {sourceName}</Trans>
                )}
            </ClickableButton>
        </div>
    );
});

'use client';

import { type LoginFallbackSource, Source } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, type ReactNode } from 'react';

const resolveFallbackImageUrl = createLookupTableResolver<LoginFallbackSource, string>(
    {
        [Source.Farcaster]: '/image/farcaster-fallback.png',
        [Source.Lens]: '/image/lens-fallback.png',
        [Source.Twitter]: '/image/x-fallback.png',
        [Source.Wallet]: '/image/wallet-fallback.png',
        [Source.Bsky]: '/image/bsky-fallback.png',
        [Source.Article]: '/image/firefly-fallback.png',
        [Source.DAOs]: '/image/firefly-fallback.png',
        [Source.Prediction]: '/image/firefly-fallback.png',
        [Source.Tokens]: '/image/firefly-fallback.png',
        [Source.Posts]: '/image/firefly-fallback.png',
        [Source.Notifications]: '/image/firefly-fallback.png',
        [Source.Swap]: '/image/firefly-fallback.png',
    },
    '',
);

const resolveConnectButtonClass = createLookupTableResolver<LoginFallbackSource, string>(
    {
        [Source.Lens]:
            'text-lensPrimary ring-lensPrimary hover:bg-[rgba(154,227,42,0.20)] hover:shadow-[0_0_16px_0_rgba(101,119,134,0.20)]',
        [Source.Farcaster]:
            'text-farcasterPrimary ring-farcasterPrimary hover:bg-fireflyBrand/20 hover:shadow-[0_0_16px_0_rgba(101,119,134,0.20)]',
        [Source.Twitter]: 'w-[203px] text-main ring-main hover:bg-main/20 hover:shadow-[rgba(101,119,134,0.20)]',
        [Source.Wallet]: 'w-[203px] text-main ring-main hover:bg-main/20 hover:shadow-[rgba(101,119,134,0.20)]',
        [Source.Bsky]:
            'w-[203px] text-[#0A7AFF] ring-[#0A7AFF] hover:bg-[#1C68F333] hover:shadow-[0_0_16px_0_rgba(101,119,134,0.20)]',
        [Source.Article]:
            'w-[203px] text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF33]/20',
        [Source.DAOs]:
            'w-[203px] text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF33]/20',
        [Source.Prediction]:
            'w-[203px] text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF33]/20',
        [Source.Posts]:
            'w-[203px] text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF33]/20',
        [Source.Notifications]:
            'w-[203px] text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF33]/20',
        [Source.Swap]:
            'w-[203px] text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF33]/20',
        [Source.Tokens]:
            'w-[203px] text-[#AD7BFF] ring-[#AD7BFF] shadow-[0_0_16px_0_rgba(101,119,134,0.2)] hover:bg-[#AD7BFF33]/20',
    },
    '',
);

const NOT_SOCIAL_SOURCES: LoginFallbackSource[] = [
    Source.Article,
    Source.DAOs,
    Source.Prediction,
    Source.Posts,
    Source.Notifications,
    Source.Swap,
    Source.Tokens,
];

export interface NotLoginFallbackProps extends HTMLProps<HTMLDivElement> {
    source: LoginFallbackSource;
    /** Display name of the source, e.g. "X", "Lens" — used in the copy and aria labels. */
    sourceName: string;
    message?: ReactNode;
    /** Whether a sign-in attempt is in progress (X only); disables the button and swaps the label. */
    connecting?: boolean;
    /** Invoked when the user clicks the connect/sign-in button. */
    onAction: () => void;
}

export const NotLoginFallback = memo<NotLoginFallbackProps>(function NotLoginFallback({
    source,
    sourceName,
    message,
    connecting = false,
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
            className={classNames(
                'flex grow flex-col items-center justify-center space-y-9 pt-[15vh] pb-12',
                className,
            )}
        >
            {/* Fallback illustration is a static app-served asset, no CDN optimization needed. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={resolveFallbackImageUrl(source)}
                width={isNotSocialSource ? 302 : 200}
                height={isNotSocialSource ? 208 : 200}
                alt={`${sourceName} login`}
            />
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
                className={classNames(
                    'rounded-[10px] bg-transparent px-5 py-3.5 text-sm font-bold shadow-sm ring-1 ring-inset',
                    source ? resolveConnectButtonClass(source) : undefined,
                )}
                disabled={connecting}
                onClick={onAction}
                aria-label={
                    isWallet
                        ? 'Connect Wallet'
                        : isNotSocialSource || isTwitter
                          ? 'Sign In'
                          : connecting
                            ? 'Connecting'
                            : `Connect to ${sourceName}`
                }
            >
                {isWallet ? (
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

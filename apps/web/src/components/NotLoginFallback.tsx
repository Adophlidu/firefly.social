'use client';

import { type LoginFallbackSource, PageRoute, Source } from '@dimensiondev/enums';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { bom } from '@dimensiondev/utils/bom';
import { classNames } from '@dimensiondev/utils/classNames';
import { createLookupTableResolver } from '@dimensiondev/utils/createLookupTableResolver';
import { Trans } from '@lingui/react/macro';
import { type HTMLProps, memo, type ReactNode } from 'react';

import { openWalletConnectModal } from '#/controllers/openWalletConnectModal.js';
import { Image } from '#/esm/Image.js';
import { resolveFallbackImageUrl } from '#/helpers/resolveFallbackImageUrl.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useAsyncStatus } from '#/hooks/useAsyncStatus.js';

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

interface NotLoginFallbackProps extends HTMLProps<HTMLDivElement> {
    source: LoginFallbackSource;
    message?: ReactNode;
}

export const NotLoginFallback = memo<NotLoginFallbackProps>(function NotLoginFallback({
    source,
    message,
    className,
    ...rest
}) {
    const fallbackImageUrl = resolveFallbackImageUrl(source);
    const isNotSocialSource = [
        Source.Article,
        Source.DAOs,
        Source.Prediction,
        Source.Posts,
        Source.Notifications,
        Source.Swap,
        Source.Tokens,
    ].includes(source);
    const isWallet = source === Source.Wallet;
    const isTwitter = source === Source.Twitter;

    const asyncStatusTwitter = useAsyncStatus(Source.Twitter);
    const isTwitterConnecting = source === Source.Twitter && asyncStatusTwitter;

    return (
        <div
            {...rest}
            className={classNames(
                'flex grow flex-col items-center justify-center space-y-9 pb-12 pt-[15vh]',
                className,
            )}
        >
            <Image
                src={fallbackImageUrl}
                width={isNotSocialSource ? 302 : 200}
                height={isNotSocialSource ? 208 : 200}
                alt={`${resolveSourceName(source)} login`}
            />
            <span className="leading-3.5 px-6 text-center text-base text-secondary">
                {message ??
                    (isNotSocialSource ? (
                        <>
                            <span className="block text-lg font-bold text-main">
                                <Trans>Sign in to Firefly</Trans>
                            </span>
                            <span className="mt-1 block leading-tight">
                                <Trans>One account for posts, tokens, DAOs, and predictions</Trans>
                            </span>
                        </>
                    ) : isTwitter ? (
                        <Trans>Your sign-in process was interrupted, please try again</Trans>
                    ) : (
                        <Trans>You need to connect your {resolveSourceName(source)} account to use this feature.</Trans>
                    ))}
            </span>
            <ClickableButton
                className={classNames(
                    'rounded-[10px] bg-transparent px-5 py-3.5 text-sm font-bold shadow-sm ring-1 ring-inset',
                    source ? resolveConnectButtonClass(source) : undefined,
                )}
                disabled={isTwitterConnecting}
                onClick={() => {
                    if (isWallet) {
                        openWalletConnectModal();
                        return;
                    }
                    if (bom.location) bom.location.href = PageRoute.Signup;
                }}
                aria-label={
                    isWallet
                        ? 'Connect Wallet'
                        : isNotSocialSource || isTwitter
                          ? 'Sign In'
                          : isTwitterConnecting
                            ? 'Connecting'
                            : `Connect to ${resolveSourceName(source)}`
                }
            >
                {isWallet ? (
                    <Trans>Connect Wallet</Trans>
                ) : isNotSocialSource || isTwitter ? (
                    <Trans>Sign In</Trans>
                ) : isTwitterConnecting ? (
                    <Trans>Connecting...</Trans>
                ) : (
                    <Trans>Connect to {resolveSourceName(source)}</Trans>
                )}
            </ClickableButton>
        </div>
    );
});

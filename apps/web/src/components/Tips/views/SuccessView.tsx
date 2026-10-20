'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { CheckCircleIcon } from '@dimensiondev/icons/CheckCircleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { multipliedBy } from '@dimensiondev/web3/numbers';
import { formatTokenAmount } from '@dimensiondev/web3/utils/formatTokenAmount';
import { Trans } from '@lingui/react/macro';
import { rootRouteId, useMatch } from '@tanstack/react-router';
import { BigNumber } from 'bignumber.js';

import { RecipientAvatar } from '#/components/Tips/RecipientAvatar.js';
import { RecipientInfo } from '#/components/Tips/RecipientInfo.js';
import { TipsStatus } from '#/components/Tips/TipsStatus.js';
import { TokenIcon } from '#/components/Tips/TokenIcon.js';
import { FIREFLY_MENTION } from '#/constants/mentions.js';
import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { getMentionCharsByIdentity } from '#/helpers/getMentionCharsByIdentity.js';
import { openWindow } from '#/helpers/openWindow.js';
import { resolveFireflyMention } from '#/helpers/resolveFireflyMention.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useCurrentVisitingChannel } from '#/hooks/useCurrentVisitingChannel.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { captureTipsSharePostEvent } from '#/providers/telemetry/captureTipsEvent.js';
import { useTipsStore } from '#/store/useTipsStore.js';

export function SuccessView() {
    const isLogin = useIsLoginFirefly();
    const { context } = useMatch({ from: rootRouteId });
    const currentChannel = useCurrentVisitingChannel();

    const { token, tokenAmount, recipient, hash, post, identity } = useTipsStore();

    const longUrl = useShareUrl(hash && token?.chainId ? RouteResolver.tx(token.chainId, hash) : '');

    const [{ loading }, sharePost] = useAsyncFn(async () => {
        try {
            if (!recipient || !isLogin) {
                context.onClose();
                return;
            }

            const fireflyProfile = post ? resolveFireflyMention(post.source) : null;
            const fireflyMention = post
                ? {
                      ...FIREFLY_MENTION,
                      content: fireflyProfile ? `@${fireflyProfile.handle}` : FIREFLY_MENTION.content,
                  }
                : FIREFLY_MENTION;

            const mentionChars = await getMentionCharsByIdentity(identity, post?.source);
            if (mentionChars) {
                openAndWaitForCloseComposeModal({
                    type: post ? 'reply' : 'compose',
                    post,
                    source: post?.source,
                    channel: post ? null : currentChannel,
                    chars: [
                        'Hi ',
                        mentionChars,
                        ` , sent you some $${token?.symbol} via `,
                        fireflyMention,
                        ' ✨ Keep shinning! \r\n',
                        longUrl,
                    ],
                }).then((res) => {
                    if (!res?.post || !hash) return;
                    captureTipsSharePostEvent(identity, hash);
                });
            }

            context.onClose();
        } catch (error) {
            enqueueErrorMessage(<Trans>Something went wrong, please try again.</Trans>, { error });
            throw error;
        }
    }, [context, post, recipient, token?.symbol, hash, currentChannel, identity, longUrl, isLogin]);

    if (!token || !recipient) return null;

    const usdValue = token.price && tokenAmount ? multipliedBy(token.price, tokenAmount).toString() : '';

    return (
        <div className="flex flex-col pt-2">
            <TipsStatus
                tone="success"
                icon={<CheckCircleIcon variant="filled" width={36} height={36} />}
                title={<Trans>Transaction completed!</Trans>}
            />
            <div className="mt-6 rounded-2xl bg-input p-4 text-left dark:bg-lightBg">
                <div className="flex items-center gap-3">
                    <TokenIcon token={token} tokenSize={40} chainSize={16} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-lg font-bold text-main">
                            {formatTokenAmount(tokenAmount, { roundingMode: BigNumber.ROUND_HALF_UP })}{' '}
                            <span className="uppercase">{token.symbol}</span>
                        </p>
                        {usdValue ? (
                            <p className="text-[13px] leading-[18px] text-second">≈ {formatTokenUSD(usdValue)}</p>
                        ) : null}
                    </div>
                </div>
                <div className="my-4 border-t border-secondaryLine" />
                <p className="mb-2 text-[13px] font-medium leading-[18px] text-second">
                    <Trans>To</Trans>
                </p>
                <div className="flex items-center gap-3">
                    <RecipientAvatar recipient={recipient} />
                    <RecipientInfo recipient={recipient} />
                </div>
            </div>
            <div className="mt-6 flex w-full gap-3 text-medium font-bold">
                {hash && token.chainId ? (
                    <ClickableButton
                        onClick={() => {
                            openWindow(RouteResolver.tx(token.chainId, hash));
                        }}
                        className="h-11 flex-1 rounded-full border border-secondaryLine text-main"
                    >
                        <Trans>Details</Trans>
                    </ClickableButton>
                ) : null}
                <ClickableButton
                    loading={loading}
                    onClick={sharePost}
                    className="h-11 flex-1 rounded-full bg-main text-primaryBottom"
                >
                    {isLogin ? <Trans>Share</Trans> : <Trans>Done</Trans>}
                </ClickableButton>
            </div>
        </div>
    );
}

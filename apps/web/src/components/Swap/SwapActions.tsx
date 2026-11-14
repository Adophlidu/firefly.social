'use client';

import { Source, SwapAccessPath, TxReactionType } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ImageIcon } from '@dimensiondev/icons/ImageIcon';
import { LightningIcon } from '@dimensiondev/icons/LightningIcon';
import { RepostIcon } from '@dimensiondev/icons/RepostIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ShareButtonWithAnimation } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { cn } from '@dimensiondev/utils/cn';
import { nFormatter } from '@dimensiondev/utils/nFormatter';
import { MenuItem } from '@headlessui/react';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { memo } from 'react';
import urlcat from 'urlcat';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { LikeButton } from '#/components/Actions/LikeButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { SwapButton } from '#/components/TokenProfile/SwapButton.js';
import { queryClient } from '#/configs/queryClient.js';
import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { openShareImageModal } from '#/controllers/openShareImageModal.js';
import { patchTransactionsQuery } from '#/helpers/patchTransactionsQuery.js';
import { isSwapIntentActivity } from '#/helpers/resolveSwapActivityStatus.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import { createTxReaction } from '#/providers/firefly/endpoint/createTxReaction.js';
import { captureShareIconClickEvent } from '#/providers/telemetry/captureClickEvent.js';
import type { SwapActivity } from '#/providers/types/Firefly.js';

interface SwapActionsProps {
    activity: SwapActivity;
    isIntent?: boolean;
    showTrade?: boolean;
}

export const SwapActions = memo<SwapActionsProps>(function SwapActions({
    activity,
    isIntent: intent,
    showTrade = true,
}) {
    const isIntent = isSwapIntentActivity(activity, intent === true);
    const isLogin = useIsLoginFirefly();
    const longShareUrl = useShareUrl(
        urlcat(SITE_URL, resolveTxPageUrl(activity.hash, activity.chain_id, activity, intent === true)),
    );
    const { register } = useShortShareUrl(longShareUrl);
    const swapQueryKey = isIntent
        ? ['swap-intent', activity.hash, activity.chain_id]
        : ['swap', activity.hash, activity.chain_id];
    const shouldReverseSwap = !activity.is_cross_chain && activity.type === 'sell' && !!activity.target_token;
    const destinationChainId = activity.to_chain_id ?? activity.chain_id;

    // The caller already loaded this activity and passes it down, so only subscribe to the cache
    // that the like/repost handlers write into — refetching here would duplicate that request.
    const { data = activity } = useQuery({
        enabled: false,
        queryKey: swapQueryKey,
        queryFn: () => activity,
    });

    const [{ loading: handleMirrorLoading }, handleMirror] = useAsyncFn(async () => {
        if (!isLogin) {
            openLoginModalWithGuard();
            return;
        }

        const result = await openAndWaitForCloseComposeModal({
            type: 'compose',
            chars: [
                t`🔥 Spotted a smart swap on Firefly! One-tap copy trading now available. #OnChainSocial`,
                ' \n\n',
                longShareUrl,
            ],
        });

        if (result) {
            const repostResult = await createTxReaction(
                TxReactionType.ShareSwap,
                activity.chain_id.toString(),
                activity.hash,
                activity.owner,
            );

            if (repostResult) {
                queryClient.setQueryData(
                    isIntent
                        ? ['swap-intent', activity.hash, activity.chain_id]
                        : ['swap', activity.hash, activity.chain_id],
                    (old?: SwapActivity) => {
                        return {
                            ...(old || activity),
                            repost_count: (old?.repost_count || activity.repost_count || 0) + 1,
                            is_repost: true,
                        };
                    },
                );

                patchTransactionsQuery(Source.Swap, (data?: SwapActivity) => {
                    if (data?.hash === activity.hash) {
                        data.repost_count = data.repost_count + 1;
                        data.is_repost = true;
                    }
                });
            }
        }
    }, [isLogin, longShareUrl, activity, isIntent]);

    return (
        <div className={cn('mt-2 flex items-center justify-between gap-2')}>
            {showTrade ? (
                <Tooltip placement="top" content={<Trans>Trade</Trans>}>
                    <SwapButton
                        loginRequired
                        aria-label={t`Trade`}
                        className="!ml-0 flex items-center !rounded-lg bg-transparent !p-0"
                        swapProps={{
                            entry: SwapAccessPath.CopyTrade,
                            chainId: shouldReverseSwap ? destinationChainId : activity.chain_id,
                            fromToken: shouldReverseSwap ? activity.to_token?.address : activity.from_token?.address,
                            toToken: shouldReverseSwap ? activity.from_token?.address : activity.to_token?.address,
                            toChainId: shouldReverseSwap ? activity.chain_id : activity.to_chain_id,
                            // The copied swap: uploaded with the copy so the backend
                            // can attribute it to this source tx and its owner.
                            copyHash: activity.hash,
                            copyOwner: activity.owner,
                        }}
                    >
                        <LightningIcon
                            variant="filled"
                            color="#ffb100"
                            width="28px"
                            height="28px"
                            className="rounded-full p-1 hover:bg-commonWarn/30"
                        />
                    </SwapButton>
                </Tooltip>
            ) : null}
            <div className={cn('flex items-center gap-5', { 'w-full justify-between': !showTrade })}>
                {!isIntent ? (
                    <div
                        className={cn('flex items-center gap-1 text-sm text-second', {
                            '!text-secondarySuccess': !!data?.is_repost,
                        })}
                    >
                        <Tooltip placement="top" content={<Trans>Repost</Trans>}>
                            <ClickableButton
                                loading={handleMirrorLoading}
                                className="inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-secondarySuccess/[.20] hover:text-secondarySuccess"
                                onClick={handleMirror}
                            >
                                <RepostIcon
                                    className={cn('size-5', {
                                        'text-secondarySuccess': !!data?.is_repost,
                                    })}
                                />
                            </ClickableButton>
                        </Tooltip>
                        {data?.repost_count && data.repost_count > 0 ? (
                            <span>{nFormatter(data.repost_count)}</span>
                        ) : null}
                    </div>
                ) : null}
                {!isIntent && data ? <LikeButton type={Source.Swap} data={data} /> : null}

                <MoreActionMenu
                    buttonClassName="!text-second"
                    tooltip={<Trans>Share</Trans>}
                    button={
                        <motion.div
                            onClick={() => captureShareIconClickEvent('Swap')}
                            whileTap={{ scale: 0.9 }}
                            className="inline-flex size-7 items-center justify-center rounded-full hover:bg-link/[0.2] hover:text-link disabled:opacity-60"
                        >
                            <ShareButtonWithAnimation />
                        </motion.div>
                    }
                >
                    <MenuGroup>
                        <MenuItem>{({ close }) => <CopyLinkButton getLink={register} onClick={close} />}</MenuItem>
                        {!isIntent ? (
                            <MenuItem>
                                {({ close }) => (
                                    <MenuButton
                                        onClick={() => {
                                            close();
                                            openShareImageModal({
                                                imageUrl: urlcat(SITE_URL, 'api/og/swap/:chainId/:hash/image', {
                                                    chainId: activity.chain_id,
                                                    hash: activity.hash,
                                                }),
                                                aspectRatio: '432 / 226',
                                                fileName: 'firefly_swap_share.jpg',
                                                enableCopy: true,
                                                onPost: handleMirror,
                                            });
                                        }}
                                    >
                                        <ImageIcon width={18} height={18} className="text-main" />
                                        <span className="font-bold leading-[22px] text-main">
                                            <Trans>Share Image</Trans>
                                        </span>
                                    </MenuButton>
                                )}
                            </MenuItem>
                        ) : null}
                    </MenuGroup>
                </MoreActionMenu>
            </div>
        </div>
    );
});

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
import { memo, useCallback, useMemo } from 'react';
import urlcat from 'urlcat';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { LikeButton } from '#/components/Actions/LikeButton.js';
import { TakeButton } from '#/components/Actions/TakeButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { SwapButton } from '#/components/TokenProfile/SwapButton.js';
import { queryClient } from '#/configs/queryClient.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { openShareImageModal } from '#/controllers/openShareImageModal.js';
import { buildLtp1TokenSwapPayload } from '#/helpers/ltp1/producers/token.js';
import { patchTransactionsQuery } from '#/helpers/patchTransactionsQuery.js';
import { isSwapIntentActivity } from '#/helpers/resolveSwapActivityStatus.js';
import { resolveTxPageUrl } from '#/helpers/resolveTxPageUrl.js';
import { toLtp1TokenSwapInput } from '#/helpers/takes/activityTakes.js';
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

    const takeInput = useMemo(
        () => (FEATURE_FLAGS.takes && !isIntent ? toLtp1TokenSwapInput(activity) : null),
        [activity, isIntent],
    );
    const buildTakePayload = useCallback(async () => {
        if (!takeInput) throw new Error('The swap has no LTP-1 context');
        return buildLtp1TokenSwapPayload(takeInput);
    }, [takeInput]);

    return (
        <div className={cn('mt-2 flex items-center justify-between gap-2')}>
            {showTrade ? (
                <SwapButton
                    loginRequired
                    className="!ml-0 flex items-center gap-1 !rounded-lg bg-transparent !p-0 !text-[12px] !font-normal !leading-5 !text-warn"
                    swapProps={{
                        entry: SwapAccessPath.CopyTrade,
                        // Mirror the recorded trade, sells included: from_token is
                        // the token the trader paid, so it stays on the pay side.
                        chainId: activity.chain_id,
                        fromToken: activity.from_token?.address,
                        toToken: activity.to_token?.address,
                        toChainId: activity.to_chain_id,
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
                    <Trans>Trade</Trans>
                </SwapButton>
            ) : null}
            <div className={cn('flex items-center gap-5', { 'w-full justify-between': !showTrade })}>
                {takeInput ? <TakeButton buildPayload={buildTakePayload} /> : null}
                {!isIntent ? (
                    <div
                        className={cn('flex items-center gap-1 text-sm text-second', {
                            '!text-secondarySuccess': !!data?.is_repost,
                        })}
                    >
                        <Tooltip placement="top" content={<Trans>Repost</Trans>}>
                            <ClickableButton
                                aria-label={t`Repost`}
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

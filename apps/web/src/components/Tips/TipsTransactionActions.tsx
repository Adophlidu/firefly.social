'use client';

import ImageDownloadIcon from '@dimensiondev/assets/image-download.svg';
import MirrorIcon from '@dimensiondev/assets/mirror.svg';
import { ExtraLikeType, Source, TipsDetailViewType, TipsNotificationType, TxReactionType } from '@dimensiondev/enums';
import { SITE_URL } from '@dimensiondev/envs/web';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { MenuButton } from '@dimensiondev/ui/MenuButton';
import { MenuGroup } from '@dimensiondev/ui/MenuGroup';
import { ShareButtonWithAnimation } from '@dimensiondev/ui/ShareButtonWithAnimation';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { classNames } from '@dimensiondev/utils/classNames';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { formatAddress } from '@dimensiondev/web3/utils/formatAddress';
import { MenuItem } from '@headlessui/react';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { type HTMLProps, useMemo } from 'react';
import urlcat from 'urlcat';

import { CopyLinkButton } from '#/components/Actions/CopyLinkButton.js';
import { LikeButton } from '#/components/Actions/LikeButton.js';
import { MoreActionMenu } from '#/components/MoreActionMenu.js';
import { FIREFLY_MENTION } from '#/constants/mentions.js';
import { openAndWaitForCloseComposeModal } from '#/controllers/openComposeModal.js';
import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { openShareImageModal } from '#/controllers/openShareImageModal.js';
import { getMentionCharsByIdentity } from '#/helpers/getMentionCharsByIdentity.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { updateTipsReactionStatus } from '#/helpers/updateTipsReactionStatus.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useShareUrl } from '#/hooks/useShareUrl.js';
import { useShortShareUrl } from '#/hooks/useShortShareUrl.js';
import type { ComposeModalOpenProps } from '#/modals/ComposeModal/types.js';
import { createTxReaction } from '#/providers/firefly/endpoint/createTxReaction.js';
import { getTipsTransactionDetail } from '#/providers/firefly/endpoint/getTipsTransactionDetail.js';
import type { TipsLikeStatusData } from '#/providers/types/Firefly.js';
import type { MentionChars } from '#/types/chars.js';

interface TipsTransactionActionsProps extends HTMLProps<HTMLDivElement> {
    txHash: string;
    tokenSymbol: string;
    fromAddress: string;
    toAddress: string;
    fromAccountId?: string;
    toAccountId?: string;
    chainId: number;
    autoQuery?: boolean;
    liked?: boolean;
    reposted?: boolean;
    view?: TipsDetailViewType;
}

async function sharePost(
    {
        tipsLink,
        tokenSymbol,
        view,
    }: {
        tipsLink: string;
        tokenSymbol: string;
        view?: TipsDetailViewType;
    },
    addressForMention: string,
    mentionChars: MentionChars | null,
) {
    const mentionNode = mentionChars || formatAddress(addressForMention, 4);

    const options: ComposeModalOpenProps =
        view === TipsDetailViewType.Receiver
            ? {
                  chars: ['Thanks ', mentionNode, ', appreciate your tip via ', FIREFLY_MENTION, ' ! 💜\r\n', tipsLink],
              }
            : {
                  chars: [
                      'Hi ',
                      mentionNode,
                      `, sent you some $${tokenSymbol} via `,
                      FIREFLY_MENTION,
                      ' ✨ Keep shining!\r\n',
                      tipsLink,
                  ],
              };

    const result = await openAndWaitForCloseComposeModal(options);
    return !!result?.post;
}

export function TipsTransactionActions({
    txHash,
    liked,
    reposted,
    view,
    tokenSymbol,
    fromAddress,
    toAddress,
    fromAccountId,
    toAccountId,
    chainId,
    autoQuery = false,
    className,
}: TipsTransactionActionsProps) {
    const isLogin = useIsLoginFirefly();
    const { data, isLoading } = useQuery({
        queryKey: ['tips', txHash, isLogin],
        enabled: autoQuery && isLogin,
        queryFn: async () => {
            return getTipsTransactionDetail(txHash, TipsNotificationType.Tip);
        },
    });

    // Composing ("Share" mirror action) carries the sender/receiver view and keeps the original link;
    // Copy link intentionally shares the neutral tx link (as a shortlink) — matches the pre-short-link
    // behavior, which only passed `view` here.
    const longUrlWithView = useShareUrl(RouteResolver.tx(chainId, txHash, view));
    const longUrl = useShareUrl(RouteResolver.tx(chainId, txHash));
    const { register } = useShortShareUrl(longUrl);

    const likedStatus = autoQuery && isLogin ? data?.has_liked : liked;
    const likeStatusData = useMemo<TipsLikeStatusData>(
        () => ({
            txHash,
            chainId,
            fromAddress,
            isLiked: likedStatus ?? false,
        }),
        [txHash, chainId, fromAddress, likedStatus],
    );

    const addressForMention = view === TipsDetailViewType.Receiver ? fromAddress : toAddress;
    const accountIdForMention = view === TipsDetailViewType.Receiver ? fromAccountId : toAccountId;
    const [{ loading }, handleSharePost] = useAsyncFn(
        // event is undefined when called from the Share Image modal's Post button (no click event to
        // stop propagation on there — it's a modal, not a nested clickable row).
        async (event?: React.MouseEvent) => {
            event?.stopPropagation();

            if (!isLogin) {
                openLoginModalWithGuard();
                return;
            }

            const mentionChars = await getMentionCharsByIdentity({
                source: accountIdForMention ? Source.Firefly : Source.Wallet,
                id: accountIdForMention || addressForMention,
            });
            const success = await sharePost(
                {
                    tipsLink: longUrlWithView,
                    tokenSymbol,
                    view,
                },
                addressForMention,
                mentionChars,
            );
            if (success) {
                runInSafeAsync(() =>
                    createTxReaction(TxReactionType.ShareTip, chainId.toString(), txHash, fromAddress),
                );
                updateTipsReactionStatus(txHash, TxReactionType.ShareTip, true);
            }
        },
        [
            txHash,
            tokenSymbol,
            isLogin,
            addressForMention,
            view,
            chainId,
            fromAddress,
            accountIdForMention,
            longUrlWithView,
        ],
    );

    const repostedStatus = autoQuery && isLogin ? data?.has_reposted : reposted;

    return (
        <div className={classNames('flex items-center justify-between', className)}>
            <div className="flex items-center gap-2 text-secondary">
                <motion.button
                    disabled={loading || isLoading}
                    onClick={handleSharePost}
                    whileTap={{ scale: 0.9 }}
                    className="flex size-7 items-center justify-center"
                >
                    {loading || isLoading ? (
                        <LoadingIcon size={16} />
                    ) : (
                        <MirrorIcon className={repostedStatus ? 'text-secondarySuccess' : ''} width={16} height={16} />
                    )}
                </motion.button>
                <LikeButton type={ExtraLikeType.Tips} data={likeStatusData} />
            </div>

            <MoreActionMenu
                button={
                    <Tooltip content={<Trans>Share</Trans>} placement="top">
                        <span className="inline-flex size-7 items-center justify-center rounded-full text-second hover:bg-link/[0.2] hover:text-link">
                            <ShareButtonWithAnimation />
                        </span>
                    </Tooltip>
                }
            >
                <MenuGroup>
                    <>
                        <MenuItem>
                            {({ close }) => (
                                <CopyLinkButton getLink={register} onClick={close}>
                                    <Trans>Copy link</Trans>
                                </CopyLinkButton>
                            )}
                        </MenuItem>
                        <MenuItem>
                            {({ close }) => (
                                <MenuButton
                                    onClick={() => {
                                        close();
                                        openShareImageModal({
                                            imageUrl: urlcat(SITE_URL, 'api/og/tip/:hash/image', {
                                                hash: txHash,
                                                view,
                                            }),
                                            aspectRatio: '1200 / 630',
                                            enableCopy: true,
                                            onPost: handleSharePost,
                                        });
                                    }}
                                >
                                    <ImageDownloadIcon width={16} height={16} />
                                    <span className="font-bold leading-[22px] text-main">
                                        <Trans>Share image</Trans>
                                    </span>
                                </MenuButton>
                            )}
                        </MenuItem>
                    </>
                </MenuGroup>
            </MoreActionMenu>
        </div>
    );
}

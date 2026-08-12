import { ArticlePlatform, ArticlePlatformId, ExtraLikeType, Source, TxReactionType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans } from '@lingui/react/macro';
import { useMutation } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { openLoginModalWithGuard } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { updateQueryForLikeReaction } from '#/helpers/updateQueryForLikeReaction.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { createTxReaction } from '#/providers/firefly/endpoint/createTxReaction.js';
import { removeTxReaction } from '#/providers/firefly/endpoint/removeTxReaction.js';
import type { SnapshotActivity } from '#/providers/snapshot/type.js';
import { captureArticleLikeSuccessEvent } from '#/providers/telemetry/captureClickEvent.js';
import { captureSwapEvent } from '#/providers/telemetry/captureSwapEvent.js';
import type { Article } from '#/providers/types/Article.js';
import type { BetsActivity, PerpsActivity, SwapActivity, TipsLikeStatusData } from '#/providers/types/Firefly.js';
import { EventId } from '#/providers/types/Telemetry.js';

export type LikeTarget =
    | {
          type: Source.Article;
          data: Article;
      }
    | {
          type: Source.DAOs;
          data: SnapshotActivity;
      }
    | {
          type: Source.Prediction;
          data: BetsActivity;
      }
    | {
          type: Source.Swap;
          data: SwapActivity;
      }
    | {
          type: Source.Perps;
          data: PerpsActivity;
      }
    | {
          type: ExtraLikeType.Tips;
          data: TipsLikeStatusData;
      };

interface LikeParams {
    reactionType: TxReactionType;
    platformId: ArticlePlatformId | string;
    reactionId: string;
    reactionOwnerId: string;
}

function resolveArticleParams(article: Article) {
    const { platform } = article;
    const reactionId = article.id;
    const reactionOwnerId = article.author.id;

    switch (platform) {
        case ArticlePlatform.Matters:
            return {
                reactionType: TxReactionType.LikeMatters,
                platformId: ArticlePlatformId.Matters,
                reactionId,
                reactionOwnerId,
            };
        case ArticlePlatform.Mirror:
            return {
                reactionType: TxReactionType.LikeMirror,
                platformId: ArticlePlatformId.Mirror,
                reactionId,
                reactionOwnerId,
            };
        case ArticlePlatform.Paragraph:
            return {
                reactionType: TxReactionType.LikeParagraph,
                platformId: ArticlePlatformId.Paragraph,
                reactionId,
                reactionOwnerId,
            };
        case ArticlePlatform.Limo:
            return {
                reactionType: TxReactionType.LikeLimo,
                platformId: ArticlePlatformId.Limo,
                reactionId,
                reactionOwnerId,
            };
        default:
            safeUnreachable(platform);
            return undefined;
    }
}
function resolveLikeParams({ type, data }: LikeTarget): LikeParams | undefined {
    switch (type) {
        case Source.Article:
            return resolveArticleParams(data);
        case Source.DAOs:
            return {
                reactionType: TxReactionType.LikeDAO,
                platformId: ArticlePlatformId.Others,
                reactionId: data.hash,
                reactionOwnerId: data.owner,
            };
        case Source.Prediction:
            return {
                reactionType: TxReactionType.LikeBets,
                platformId: ArticlePlatformId.Others,
                reactionId: data.transactionHash,
                reactionOwnerId: data.owner,
            };
        case Source.Swap:
            return {
                reactionType: TxReactionType.LikeSwap,
                platformId: data.chain_id.toString(),
                reactionId: data.hash,
                reactionOwnerId: data.owner,
            };
        case Source.Perps:
            return {
                reactionType: TxReactionType.LikePerps,
                // Hyperliquid chain id; perps has no EVM chainId concept.
                platformId: '999',
                reactionId: data.tx_key,
                reactionOwnerId: data.owner,
            };
        case ExtraLikeType.Tips:
            return {
                reactionType: TxReactionType.LikeTip,
                platformId: data.chainId.toString(),
                reactionId: data.txHash,
                reactionOwnerId: data.fromAddress,
            };
        default:
            safeUnreachable(type);
            return undefined;
    }
}

interface LikeToastMessages {
    success: { liked: ReactNode; unliked: ReactNode };
    error: { liked: ReactNode; unliked: ReactNode };
}

const LIKE_TOAST_MESSAGES: Record<LikeTarget['type'], LikeToastMessages> = {
    [Source.Article]: {
        success: { liked: <Trans>Article liked.</Trans>, unliked: <Trans>Article unliked.</Trans> },
        error: { liked: <Trans>Failed to like article.</Trans>, unliked: <Trans>Failed to unlike article.</Trans> },
    },
    [Source.DAOs]: {
        success: { liked: <Trans>Snapshot liked.</Trans>, unliked: <Trans>Snapshot unliked.</Trans> },
        error: { liked: <Trans>Failed to like snapshot.</Trans>, unliked: <Trans>Failed to unlike snapshot.</Trans> },
    },
    [Source.Prediction]: {
        success: { liked: <Trans>Prediction liked.</Trans>, unliked: <Trans>Prediction unliked.</Trans> },
        error: {
            liked: <Trans>Failed to like prediction.</Trans>,
            unliked: <Trans>Failed to unlike prediction.</Trans>,
        },
    },
    [Source.Swap]: {
        success: { liked: <Trans>Swap liked.</Trans>, unliked: <Trans>Swap unliked.</Trans> },
        error: { liked: <Trans>Failed to like swap.</Trans>, unliked: <Trans>Failed to unlike swap.</Trans> },
    },
    [Source.Perps]: {
        success: { liked: <Trans>Trade liked.</Trans>, unliked: <Trans>Trade unliked.</Trans> },
        error: { liked: <Trans>Failed to like trade.</Trans>, unliked: <Trans>Failed to unlike trade.</Trans> },
    },
    [ExtraLikeType.Tips]: {
        success: { liked: <Trans>Tip liked.</Trans>, unliked: <Trans>Tip unliked.</Trans> },
        error: { liked: <Trans>Failed to like tip.</Trans>, unliked: <Trans>Failed to unlike tip.</Trans> },
    },
};

function getSuccessMessage(type: LikeTarget['type'], liked: boolean) {
    const messages = LIKE_TOAST_MESSAGES[type].success;
    return liked ? messages.liked : messages.unliked;
}
function getErrorMessage(type: LikeTarget['type'], liked: boolean) {
    const messages = LIKE_TOAST_MESSAGES[type].error;
    return liked ? messages.liked : messages.unliked;
}
function captureLikeEvent({ type, data }: LikeTarget, liked: boolean) {
    switch (type) {
        case Source.Article:
            return captureArticleLikeSuccessEvent(data.id);
        case Source.Swap:
            return liked ? captureSwapEvent(EventId.EVENT_LIKE_SWAP_CLICK) : undefined;
        case Source.DAOs:
        case Source.Prediction:
        case Source.Perps:
        case ExtraLikeType.Tips:
            return;
        default:
            safeUnreachable(type);
            return;
    }
}

export function useToggleLike(target: LikeTarget) {
    const isLogin = useIsLoginFirefly();
    const likeParams = resolveLikeParams(target);

    return useMutation({
        mutationKey: [target.type, likeParams?.reactionType, likeParams?.platformId, likeParams?.reactionId],
        mutationFn: async (isLiked: boolean) => {
            if (!isLogin) {
                openLoginModalWithGuard();
                return;
            }
            if (!likeParams) return;

            try {
                if (isLiked) {
                    await removeTxReaction(likeParams.reactionType, [likeParams.reactionId]);
                } else {
                    await createTxReaction(
                        likeParams.reactionType,
                        likeParams.platformId.toString(),
                        likeParams.reactionId,
                        likeParams.reactionOwnerId,
                    );
                }

                updateQueryForLikeReaction(target, isLiked);
                captureLikeEvent(target, !isLiked);

                enqueueSuccessMessage(getSuccessMessage(target.type, !isLiked));
            } catch (error) {
                enqueueMessageFromError(error, getErrorMessage(target.type, !isLiked));
                throw error;
            }
        },
    });
}

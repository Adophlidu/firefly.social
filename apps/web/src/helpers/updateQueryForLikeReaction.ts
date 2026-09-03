import { ExtraLikeType, Source, TxReactionType } from '@dimensiondev/enums';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { produce } from 'immer';

import { queryClient } from '#/configs/queryClient.js';
import type { PageData } from '#/decorators/types.js';
import { patchPredictionActivityData } from '#/helpers/patchPredictionActivityData.js';
import { patchTransactionsQuery } from '#/helpers/patchTransactionsQuery.js';
import { updateTipsReactionStatus } from '#/helpers/updateTipsReactionStatus.js';
import type { LikeTarget } from '#/hooks/useToggleLike.js';
import type { SnapshotActivity } from '#/providers/snapshot/type.js';
import type { Article } from '#/providers/types/Article.js';
import type { BetsActivity, PerpsActivity, SwapActivity } from '#/providers/types/Firefly.js';

function updateQueryForArticle(article: Article, isLiked: boolean) {
    queryClient.setQueryData<Article>(['article', article.id], (old) => {
        if (!old) return old;
        return produce(old, (draft) => {
            draft.isLiked = !isLiked;
            draft.likeCount = (article.likeCount || 0) + (isLiked ? -1 : 1);
        });
    });

    queryClient.setQueriesData<PageData<Article>>(
        {
            queryKey: ['articles'],
        },
        (old) => {
            if (!old) return old;

            return produce(old, (draft) => {
                draft.pages.forEach((page) => {
                    page.data.forEach((oldData) => {
                        if (oldData.id === article.id) {
                            oldData.isLiked = !isLiked;
                            oldData.likeCount = (oldData.likeCount || 0) + (isLiked ? -1 : 1);
                        }
                    });
                });
            });
        },
    );

    queryClient.setQueryData<Article>(['article-detail', article.id], (old) => {
        if (!old) return old;

        return produce(old, (draft) => {
            draft.isLiked = !isLiked;
            draft.likeCount = (draft.likeCount || 0) + (isLiked ? -1 : 1);
        });
    });
}
function updateQueryForSnapshot(activity: SnapshotActivity, isLiked: boolean) {
    queryClient.setQueriesData<PageData<SnapshotActivity>>(
        {
            queryKey: ['activities'],
        },
        (old) => {
            if (!old) return old;

            return produce(old, (draft) => {
                draft.pages.forEach((page) => {
                    page.data.forEach((item: any) => {
                        if (item.source === 'DAOs' && item.data?.hash === activity.hash) {
                            item.data.isLiked = !isLiked;
                            item.data.likeCount = (item.data.likeCount || 0) + (isLiked ? -1 : 1);
                        }
                    });
                });
            });
        },
    );

    queryClient.setQueriesData<{
        pages: Array<{ data: SnapshotActivity[] }>;
    }>(
        {
            queryKey: ['snapshots'],
        },
        (old) => {
            if (!old) return old;

            return produce(old, (draft) => {
                draft.pages.forEach((page) => {
                    page.data.forEach((oldData: SnapshotActivity) => {
                        if (oldData.hash === activity.hash) {
                            oldData.isLiked = !isLiked;
                            oldData.likeCount = (oldData.likeCount || 0) + (isLiked ? -1 : 1);
                        }
                    });
                });
            });
        },
    );
}
function updateQueryForPolymarket(activity: BetsActivity, isLiked: boolean) {
    patchPredictionActivityData((oldData) => {
        if (oldData.transactionHash === activity.transactionHash) {
            oldData.isLiked = !isLiked;
            oldData.likeCount = (activity.likeCount || 0) + (isLiked ? -1 : 1);
        }
    });
}
function updateQueryForSwap(activity: SwapActivity, isLiked: boolean) {
    queryClient.setQueriesData<PageData<SwapActivity>>(
        {
            queryKey: ['swaps'],
        },
        (old) => {
            if (!old) return old;

            return produce(old, (draft) => {
                draft.pages.forEach((page) => {
                    page.data.forEach((oldData) => {
                        if (oldData.hash === activity.hash) {
                            oldData.is_like = !isLiked;
                            oldData.like_count = oldData.like_count + (isLiked ? -1 : 1);
                        }
                    });
                });
            });
        },
    );

    patchTransactionsQuery(Source.Swap, (data) => {
        if (data.hash === activity.hash) {
            data.is_like = !isLiked;
            data.like_count = data.like_count + (isLiked ? -1 : 1);
        }
    });

    // Seed from `activity` when the entry is absent: the detail page renders SwapActions from a
    // prop and only subscribes to this key, so bailing on a cache miss would drop the update.
    queryClient.setQueryData<SwapActivity>(['swap', activity.hash, activity.chain_id], (old) => {
        return produce(old ?? activity, (draft) => {
            draft.is_like = !isLiked;
            draft.like_count = draft.like_count + (isLiked ? -1 : 1);
        });
    });
}
function updateQueryForPerps(activity: PerpsActivity, isLiked: boolean) {
    // Perps activity items live in the unified transactions caches
    // (['transactions', ...] and ['profile', 'transactions', ...]) — patch them there.
    // Do NOT prefix-patch ['perps']: the perps *trading* UI keys its queries under
    // ['perps', ...] (markets / account / orders / fills via perpsQueryKeys), and those
    // are not paged PageData<PerpsActivity> — a setQueriesData({ queryKey: ['perps'] })
    // would match them and throw on draft.pages.forEach().
    patchTransactionsQuery(Source.Perps, (data) => {
        if (data.tx_key === activity.tx_key) {
            data.is_like = !isLiked;
            data.like_count = data.like_count + (isLiked ? -1 : 1);
        }
    });
}

export function updateQueryForLikeReaction(target: LikeTarget, isLiked: boolean) {
    switch (target.type) {
        case Source.Article:
            return updateQueryForArticle(target.data, isLiked);
        case Source.DAOs:
            return updateQueryForSnapshot(target.data, isLiked);
        case Source.Prediction:
            return updateQueryForPolymarket(target.data, isLiked);
        case Source.Swap:
            return updateQueryForSwap(target.data, isLiked);
        case Source.Perps:
            return updateQueryForPerps(target.data, isLiked);
        case ExtraLikeType.Tips:
            return updateTipsReactionStatus(target.data.txHash, TxReactionType.LikeTip, !isLiked);
        default:
            safeUnreachable(target);
            return;
    }
}

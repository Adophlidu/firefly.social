import { Source, WatchType } from '@dimensiondev/enums';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils';
import { type Draft, produce } from 'immer';

import { queryClient } from '#/configs/queryClient.js';
import type { PageData } from '#/decorators/types.js';
import { overrideProviderMethod } from '#/decorators/overrideProviderMethod.js';
import { patchActivitiesQuery } from '#/helpers/patchActivitiesQuery.js';
import { patchTransactionsQuery } from '#/helpers/patchTransactionsQuery.js';
import type { FireflyWallet } from '#/providers/firefly/Wallet.js';
import type { Article } from '#/providers/types/Article.js';
import type { ClassType } from '#/types/utility.js';

function toggleWatch(address: string, status: boolean) {
    const patcher = (old: Draft<PageData<Article>> | undefined) => {
        if (!old) return old;
        return produce(old, (draft) => {
            for (const page of draft.pages) {
                if (!page) continue;

                for (const article of page.data) {
                    if (!isSameEthereumAddress(article.author.id, address)) continue;
                    article.author.isFollowing = status;
                }
            }
        });
    };
    queryClient.setQueriesData<PageData<Article>>({ queryKey: ['articles'] }, patcher);
    patchActivitiesQuery(Source.Article, (item) => {
        if (isSameEthereumAddress(item.author.id, address)) {
            item.author.isFollowing = status;
        }
    });

    queryClient.setQueriesData<PageData<Article>>({ queryKey: ['posts', Source.Article, 'bookmark'] }, patcher);
    queryClient.setQueriesData<Article>({ queryKey: ['article-detail'] }, (old) => {
        if (!old) return;
        return produce(old, (draft) => {
            if (!isSameEthereumAddress(draft.author.id, address)) return;
            draft.author.isFollowing = status;
        });
    });
    queryClient.setQueryData(['follow-wallet', address.toLowerCase()], status);

    patchTransactionsQuery(Source.Prediction, undefined, ({ followingSources }) => {
        return !(
            followingSources?.length === 1 &&
            followingSources[0]?.type === WatchType.Wallet &&
            isSameEthereumAddress(followingSources[0].walletAddress, address)
        );
    });
}

const METHODS_BE_OVERRIDDEN = ['watchWallet', 'unwatchWallet'] as const;

export function SetQueryDataForWatchWallet() {
    return function decorator<T extends ClassType<FireflyWallet>>(target: T): T {
        for (const key of METHODS_BE_OVERRIDDEN) {
            overrideProviderMethod(target, key, (method) => {
                const m = method as (address: string) => ReturnType<FireflyWallet[typeof key]>;
                return async (address: string) => {
                    const status = key === 'watchWallet';
                    try {
                        toggleWatch(address, status);
                        return await m.call(target.prototype, address);
                    } catch (error) {
                        // rolling back
                        toggleWatch(address, !status);
                        throw error;
                    }
                };
            });
        }

        return target;
    };
}

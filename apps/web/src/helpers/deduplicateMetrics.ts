import { SourceInURL } from '@dimensiondev/enums';

import type { MetricsMetaInfo } from '#/providers/types/Firefly.js';

type MetricsAccount = Pick<MetricsMetaInfo, 'platform' | 'profileId'>;

export function isSameMetricsAccount(account: MetricsAccount, otherAccount: MetricsAccount) {
    if (account.platform !== otherAccount.platform) return false;

    if (account.platform === SourceInURL.Lens) {
        return account.profileId.toLowerCase() === otherAccount.profileId.toLowerCase();
    }

    return account.profileId === otherAccount.profileId;
}

export function deduplicateMetrics<T extends { metaInfo: MetricsMetaInfo }>(metrics: T[]) {
    const uniqueMetrics: T[] = [];

    for (const metric of metrics) {
        const index = uniqueMetrics.findIndex((item) => isSameMetricsAccount(item.metaInfo, metric.metaInfo));
        if (index === -1) {
            uniqueMetrics.push(metric);
            continue;
        }

        if (Number(metric.metaInfo.loginTime) > Number(uniqueMetrics[index].metaInfo.loginTime)) {
            uniqueMetrics[index] = metric;
        }
    }

    return uniqueMetrics;
}

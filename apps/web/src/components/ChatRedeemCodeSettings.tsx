'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Badge } from '@dimensiondev/ui/Badge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { formatRelativeTime } from '@dimensiondev/utils/formatRelativeTime';
import { formatCompactCount } from '@dimensiondev/utils/nFormatter';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { ChatInviteCodeForm } from '#/components/ChatInviteCodeForm.js';
import type { AiRedemption } from '#/helpers/aiQuota.js';
import { enqueueInfoMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';
import { useAiRedemptions } from '#/hooks/useChatAccess.js';

interface ChatRedeemCodeSettingsProps {
    onBack: () => void;
}

function isExpired(expiresAt: string | null) {
    return !!expiresAt && Date.parse(expiresAt) <= Date.now();
}

const RedemptionRow = memo(function RedemptionRow({ item }: { item: AiRedemption }) {
    const { t, i18n } = useLingui();
    const expired = isExpired(item.expiresAt);
    const expiresLabel = item.expiresAt
        ? new Intl.DateTimeFormat(i18n.locale, { dateStyle: 'medium' }).format(new Date(item.expiresAt))
        : null;

    return (
        <li className="flex flex-col gap-1 rounded-xl px-3 py-2.5 hover:bg-lightBg">
            <div className="flex items-center gap-2">
                <span
                    className={cn('min-w-0 flex-1 truncate text-sm font-semibold text-main', item.code && 'font-mono')}
                >
                    {item.code ?? t`Granted by Firefly`}
                </span>
                {expired ? (
                    <Badge tone="danger" size="sm">
                        <Trans>Expired</Trans>
                    </Badge>
                ) : null}
                <span className="shrink-0 text-sm text-second">+{formatCompactCount(item.credits)}</span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-second">
                <span>
                    <Trans>Redeemed {formatRelativeTime(item.redeemedAt, { locale: i18n.locale })}</Trans>
                </span>
                {expiresLabel ? (
                    expired ? (
                        <span>
                            <Trans>Expired {expiresLabel}</Trans>
                        </span>
                    ) : (
                        <span>
                            <Trans>Expires {expiresLabel}</Trans>
                        </span>
                    )
                ) : (
                    <span>
                        <Trans>No expiry</Trans>
                    </span>
                )}
            </div>
        </li>
    );
});

const RedemptionHistory = memo(function RedemptionHistory() {
    const { t } = useLingui();
    const { data, error, isLoading, refetch } = useAiRedemptions();

    if (isLoading && data === undefined) {
        return (
            <div className="flex flex-col gap-2 pt-2" aria-busy="true" aria-label={t`Loading redemption history`}>
                {Array.from({ length: 3 }, (_, index) => (
                    <div key={index} className="flex flex-col gap-2 rounded-xl px-3 py-2.5">
                        <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-20 rounded" />
                            <Skeleton className="ml-auto h-4 w-10 rounded" />
                        </div>
                        <Skeleton className="h-3 w-2/3 rounded" />
                    </div>
                ))}
            </div>
        );
    }

    if (error && data === undefined) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-6">
                <p className="text-sm text-second">
                    <Trans>Failed to load redemption history.</Trans>
                </p>
                <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                    <Trans>Retry</Trans>
                </ActionButton>
            </div>
        );
    }

    if (!data?.length) {
        return (
            <div className="flex items-center justify-center py-6">
                <NoResultsFallback size="sm" message={t`No redeemed codes yet.`} />
            </div>
        );
    }

    return (
        <ul className="flex flex-col gap-0.5 pt-1">
            {data.map((item) => (
                <RedemptionRow key={`${item.source}-${item.code ?? 'admin'}-${item.redeemedAt}`} item={item} />
            ))}
        </ul>
    );
});

/** Usage settings' Redeem Code sub-page: tops up the AI usage of a user who already has access. */
export const ChatRedeemCodeSettings = memo(function ChatRedeemCodeSettings({ onBack }: ChatRedeemCodeSettingsProps) {
    const { t } = useLingui();

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="shrink-0">
                <div className="-ml-2 flex items-center gap-1">
                    <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={onBack} />
                    <h3 className="text-base font-bold text-main">
                        <Trans>Redeem Code</Trans>
                    </h3>
                </div>
                <p className="pb-4 pt-1 text-sm text-second">
                    <Trans>Enter a code to add more AI usage.</Trans>
                </p>
                <ChatInviteCodeForm
                    inline
                    inputLabel={t`Redeem code`}
                    placeholder={t`Enter code here`}
                    submitLabel={<Trans>Redeem</Trans>}
                    onRedeemed={(result) => {
                        if (result.alreadyRedeemed) enqueueInfoMessage(t`You have already redeemed this code.`);
                        else enqueueSuccessMessage(t`Code redeemed.`);
                    }}
                />
                <h4 className="pt-6 text-sm font-bold text-main">
                    <Trans>Redemption history</Trans>
                </h4>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
                <RedemptionHistory />
            </div>
        </div>
    );
});

'use client';

import { resolveAiQuotaUsage } from '@dimensiondev/ai-quota/helpers';
import type { AiQuota } from '@dimensiondev/ai-quota/types';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Modal } from '@dimensiondev/ui/Modal';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { aiQuotaClient } from '#/lib/aiQuotaClient.js';

/** Credit amounts are decimal integer strings; format them as BigInt so large values keep precision. */
function formatCredits(value: string, locale: string) {
    try {
        return BigInt(value).toLocaleString(locale);
    } catch {
        return value;
    }
}

/** `/usage`: a short text summary of the current AI credit balance. */
export const ChatUsageModal = memo(function ChatUsageModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { i18n } = useLingui();
    const [quota, setQuota] = useState<AiQuota | null>(null);
    const [failed, setFailed] = useState(false);
    const [loading, setLoading] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        setQuota(null);
        setFailed(false);
        setLoading(true);
        void aiQuotaClient
            .getQuota({ force: true })
            .then((next) => {
                if (!cancelled) setQuota(next);
            })
            .catch(() => {
                if (!cancelled) setFailed(true);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, [open, attempt]);

    const usage = quota ? resolveAiQuotaUsage(quota) : null;
    const claimed = quota ? formatCredits(quota.totalCredits, i18n.locale) : null;
    const remaining = quota ? formatCredits(quota.remainingCredits, i18n.locale) : null;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={<Trans>Usage</Trans>}
            enableClose
            className="w-[320px] max-w-[calc(100vw-32px)] md:w-[420px]"
            panelClassName="p-0"
        >
            <div className="flex flex-col gap-4 p-6 pt-0 text-medium text-main">
                {loading && !quota ? (
                    <div className="flex items-center justify-center py-6">
                        <LoadingIcon size="lg" className="text-second" />
                    </div>
                ) : null}
                {failed ? (
                    <>
                        <p>
                            <Trans>Failed to load AI usage.</Trans>
                        </p>
                        <ActionButton
                            size="sm"
                            variant="secondary"
                            className="w-auto self-start"
                            onClick={() => setAttempt((n) => n + 1)}
                        >
                            <Trans>Retry</Trans>
                        </ActionButton>
                    </>
                ) : null}
                {usage && claimed && remaining ? (
                    <p>
                        {usage.limitReached ? (
                            <Trans>
                                Claimed {claimed} credits. You've used all of them. Redeem an invite code to keep
                                chatting.
                            </Trans>
                        ) : (
                            <Trans>
                                Claimed {claimed} credits. Used {usage.usedPercent}%. {remaining} credits remain.
                            </Trans>
                        )}
                    </p>
                ) : null}
            </div>
        </Modal>
    );
});

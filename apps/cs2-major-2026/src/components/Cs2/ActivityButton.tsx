'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';
import { useAsyncFn } from 'react-use';
import { toast } from 'sonner';

import { openShareCompose } from '#/helpers/share.js';
import { useJoinActivity } from '#/hooks/useCampaign.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';
import { useLogin, useLoginState } from '#/hooks/useLogin.js';
import { captureJoinClick, captureShareClick } from '#/providers/telemetry/captureCs2Event.js';
import { ensurePolymarketProxyAddress } from '#/services/polymarket/index.js';

type Variant = 'comingSoon' | 'joinNow' | 'share' | 'ended';

/**
 * Hero CTA: Coming Soon → Join Now → Share Event → Event Ended. Joining needs
 * a login, so a signed-out tap asks for one first.
 */
export const ActivityButton = memo(function ActivityButton() {
    const t = useTranslations('cs2.cta');
    const {
        activityStatus,
        activityStatusLoading,
        activityStateResolved,
        joined: hasJoined,
        isAccountResolving,
    } = useGlobalData();
    const join = useJoinActivity();
    const [, login] = useLogin();
    const { data: token } = useLoginState();

    const joined = join.isSuccess || hasJoined;
    const variant: Variant =
        activityStatus === 'not_started'
            ? 'comingSoon'
            : activityStatus === 'ended'
              ? 'ended'
              : joined
                ? 'share'
                : 'joinNow';
    const disabled = variant === 'comingSoon' || variant === 'ended';

    // Until the join flag is known, a spinner beats flashing the wrong label.
    const resolving = variant === 'joinNow' && (isAccountResolving || (!!token && !activityStateResolved));

    const [{ loading }, handleClick] = useAsyncFn(async () => {
        if (variant === 'joinNow') {
            void captureJoinClick();
            if (!token) {
                await login();
                return;
            }
            try {
                await ensurePolymarketProxyAddress();
                await join.mutateAsync();
                toast.success(t('joined'));
            } catch {
                toast.error(t('joinError'));
            }
            return;
        }

        if (variant === 'share') {
            void captureShareClick();
            try {
                await openShareCompose();
            } catch (error) {
                toast.error(`${error}`.includes('BRIDGE_NOT_SUPPORTED') ? t('shareUnsupported') : t('shareError'));
            }
        }
    }, [variant, token, login, join, t]);

    if (activityStatusLoading) {
        return (
            <div
                aria-hidden
                className="inline-flex min-h-[60px] min-w-[200px] animate-pulse bg-white/10 px-10 py-4 align-top"
            />
        );
    }

    return (
        <button
            type="button"
            disabled={disabled || loading || resolving}
            onClick={handleClick}
            className="bg-cs2-red font-display inline-flex min-h-[60px] min-w-[200px] items-center justify-center px-10 py-4 text-lg font-bold tracking-[0.1em] text-white uppercase shadow-[0_20px_25px_-5px_rgba(0,0,0,0.1),0_8px_10px_-6px_rgba(0,0,0,0.1)] transition-opacity enabled:hover:opacity-90 enabled:active:translate-y-px disabled:cursor-not-allowed"
        >
            {resolving || loading ? (
                <span className="inline-block size-5 animate-spin rounded-full border-2 border-current border-r-transparent" />
            ) : (
                t(variant)
            )}
        </button>
    );
});

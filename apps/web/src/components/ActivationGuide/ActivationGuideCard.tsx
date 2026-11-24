'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { AsideTitle } from '@dimensiondev/ui/AsideTitle';
import { CircleCheckboxIcon } from '@dimensiondev/ui/CircleCheckboxIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useSyncExternalStore } from 'react';

import { Link } from '#/components/Link.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import {
    dismissActivationGuide,
    getActivationGuideRevision,
    getActivationGuideState,
    markActivationGuideExposed,
    subscribeActivationGuide,
    wasActivationGuideExposed,
} from '#/helpers/activationGuide.js';
import {
    captureActivationGuideDismiss,
    captureActivationGuideExpose,
} from '#/providers/telemetry/captureActivationGuideEvent.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

/**
 * The first-session activation checklist (#11610): post/like/comment once and open a prediction.
 * Rendered only for accounts this browser signed up (the signup flow seeds the state), hidden
 * once both steps are done or the visitor dismisses it, and never while
 * `FEATURE_FLAGS.activationGuide` is off. Fully local: no requests, no blocking.
 */
export const ActivationGuideCard = memo(function ActivationGuideCard() {
    // Every storage write bumps the revision, so a like or a market visit ticks the card instantly.
    useSyncExternalStore(subscribeActivationGuide, getActivationGuideRevision, getActivationGuideRevision);

    const accountId = useFireflyProfileStore.use.currentProfileSession()?.profileId;
    const state = accountId ? getActivationGuideState(String(accountId)) : null;
    const visible = FEATURE_FLAGS.activationGuide && !!state && !state.dismissed && !(state.engage && state.prediction);

    useEffect(() => {
        if (!visible || !accountId) return;
        const key = String(accountId);
        if (wasActivationGuideExposed(key)) return;
        markActivationGuideExposed(key);
        captureActivationGuideExpose(state?.engage ?? false, state?.prediction ?? false);
    }, [visible, accountId, state?.engage, state?.prediction]);

    if (!visible || !state || !accountId) return null;

    const onDismiss = () => {
        captureActivationGuideDismiss(state.engage, state.prediction);
        dismissActivationGuide(String(accountId));
    };

    return (
        <section>
            <AsideTitle
                caption={<Trans>Get started</Trans>}
                more={<IconButton size="sm" icon={CloseIcon} label={t`Dismiss`} onClick={onDismiss} />}
            />
            <ul className="rounded-xl border border-line bg-white px-3 py-1.5 dark:bg-primaryBottom">
                <li className="flex items-start gap-2.5 py-2.5">
                    <CircleCheckboxIcon size={20} checked={state.engage} className="mt-0.5 shrink-0" />
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-sm font-bold">
                            <Trans>Join the conversation</Trans>
                        </span>
                        <span className="text-xs text-secondary">
                            <Trans>Post, like, or comment on anything</Trans>
                        </span>
                    </div>
                </li>
                <li className="flex items-start gap-2.5 border-t border-line py-2.5">
                    <CircleCheckboxIcon size={20} checked={state.prediction} className="mt-0.5 shrink-0" />
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-sm font-bold">
                            <Trans>Explore a prediction</Trans>
                        </span>
                        <span className="text-xs text-secondary">
                            <Trans>See what the crowd is betting on</Trans>
                        </span>
                        {!state.prediction && (
                            <Link href="/predictions" prefetch={false} className="text-xs font-medium text-highlight">
                                <Trans>Browse predictions</Trans>
                            </Link>
                        )}
                    </div>
                </li>
            </ul>
        </section>
    );
});

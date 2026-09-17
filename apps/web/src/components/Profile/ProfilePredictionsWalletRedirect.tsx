'use client';

import { useRouter } from '@bprogress/next';
import { useSearchParams } from 'next/navigation.js';
import { useContext, useEffect } from 'react';

import { ProfileContext } from '#/contexts/ProfileContext.js';
import {
    getPredictionsWalletRedirectUrl,
    PREDICTIONS_REDIRECT_PARAM,
    resolvePredictionsRedirectWalletProfile,
} from '#/helpers/predictionsWalletRedirect.js';

/** Landed on a trader's social profile from a prediction activity; hop to their first linked wallet's predictions tab once related profiles are in. */
export function ProfilePredictionsWalletRedirect() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { profiles } = useContext(ProfileContext);
    const shouldRedirect = searchParams.get(PREDICTIONS_REDIRECT_PARAM) === '1';

    useEffect(() => {
        if (!shouldRedirect || !profiles.length) return;
        const walletProfile = resolvePredictionsRedirectWalletProfile(profiles);
        if (!walletProfile) return;
        router.replace(getPredictionsWalletRedirectUrl(walletProfile));
    }, [shouldRedirect, profiles, router]);

    return null;
}

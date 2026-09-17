'use client';

import { useRouter } from '@bprogress/next';
import { useSearchParams } from 'next/navigation.js';
import { useContext, useEffect } from 'react';

import { ProfileContext } from '#/contexts/ProfileContext.js';
import {
    getPredictionsWalletRedirectUrl,
    PREDICTIONS_WALLET_REDIRECT_PARAM,
    resolvePredictionsRedirectWalletProfile,
} from '#/helpers/predictionsWalletRedirect.js';

/** Landed on a trader's social profile from a prediction activity; hop to their wallet's predictions tab once related profiles are in. */
export function ProfilePredictionsWalletRedirect() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { profiles } = useContext(ProfileContext);
    const targetWallet = searchParams.get(PREDICTIONS_WALLET_REDIRECT_PARAM);

    useEffect(() => {
        if (!targetWallet || !profiles.length) return;
        const walletProfile = resolvePredictionsRedirectWalletProfile(profiles, targetWallet);
        if (!walletProfile) return;
        router.replace(getPredictionsWalletRedirectUrl(walletProfile));
    }, [targetWallet, profiles, router]);

    return null;
}

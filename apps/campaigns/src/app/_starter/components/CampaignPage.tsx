'use client';

import { useTranslations } from 'next-intl';
import { memo } from 'react';

import {
    campaign,
    campaignEvents,
    useAccountProfile,
    useAccountQuerySync,
    useLogin,
    useLoginState,
} from '#/app/_starter/campaign.js';

export const CampaignPage = memo(function CampaignPage() {
    const t = useTranslations();
    const { data: token } = useLoginState();
    const { data: profile } = useAccountProfile();
    const [{ loading }, login] = useLogin();
    useAccountQuerySync(token, campaignEvents.resetAccountId);

    return (
        <main className="mx-auto flex min-h-svh max-w-3xl flex-col items-center justify-center gap-4 p-6 text-center">
            <h1 className="text-4xl font-bold">{t('title')}</h1>
            <p>{t('description')}</p>
            {token ? (
                <p>{t('signedInAs', { name: profile?.nickname ?? '' })}</p>
            ) : (
                <button
                    type="button"
                    className="bg-accent rounded-full px-6 py-2 font-medium text-white disabled:opacity-50"
                    disabled={loading}
                    onClick={login}
                >
                    {t('signIn')}
                </button>
            )}
            <button
                type="button"
                className="underline"
                onClick={async () => {
                    await campaignEvents.captureRedirectClick();
                    await campaign.openFireflyPage('/predictions');
                }}
            >
                {t('viewMarkets')}
            </button>
        </main>
    );
});

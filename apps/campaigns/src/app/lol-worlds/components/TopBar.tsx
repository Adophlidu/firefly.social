'use client';

import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';
import { useTranslations } from 'next-intl';
import { memo } from 'react';
import { toast } from 'sonner';

import { LOL_EVENT_ACTIVITY_URL } from '#/app/lol-worlds/constants/lolConfig.js';

function ArrowLeftIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M15 19.92L8.48 13.4C7.71 12.63 7.71 11.37 8.48 10.6L15 4.08"
                stroke="#fff"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

function ExportIcon() {
    return (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M13 11L21.2 2.8" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M22 6.8V2H17.2" stroke="#fff" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            <path
                d="M11 2H9C4 2 2 4 2 9V15C2 20 4 22 9 22H15C20 22 22 20 22 15V13"
                stroke="#fff"
                strokeWidth={1.5}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

/** Copy to clipboard as the fallback wherever no share sheet exists. */
async function copyLink(url: string, notify: () => void) {
    await navigator.clipboard.writeText(url);
    notify();
}

/** English, like the other campaigns' compose copy — the post cross-posts to every signed-in platform. */
const SHARE_COMPOSE_TEXT =
    'LoL Worlds 2026 prediction contest is live on Firefly! Predict the playoff matches, climb the points leaderboard, and win a share of the prize pool.';

/**
 * Top bar on the campaign blue. Mobile only, it pins to the top and carries
 * back (left) and share (right); from `sm` up it is the plain static strip.
 * In the web embed the host page is same-origin (the rewrite proxies this app),
 * so `window.parent.history` is reachable and back leaves the host's event route.
 */
export const TopBar = memo(function TopBar() {
    const t = useTranslations('lol.topbar');

    const handleBack = () => {
        if (nativeBridgeProvider.supported) {
            void requestNativeBridge(SupportedMethod.BACK, {}).catch(() => window.history.back());
            return;
        }

        try {
            window.parent.history.back();
        } catch {
            // Cross-origin parent has no reachable history; fall back to our own.
            window.history.back();
        }
    };

    const handleShare = async () => {
        const text = `${SHARE_COMPOSE_TEXT}\n\n${LOL_EVENT_ACTIVITY_URL}`;
        // Like the hotpot and world cup events, share opens the Firefly composer
        // (a cross post) — not the OS share sheet.
        if (nativeBridgeProvider.supported) {
            try {
                await requestNativeBridge(SupportedMethod.COMPOSE, {
                    text,
                    activity: LOL_EVENT_ACTIVITY_URL,
                });
                return;
            } catch {
                // fall through to the browser path
            }
        } else if (isEmbedded()) {
            try {
                await iframeBridgeProvider.request(IframeBridgeMethod.COMPOSE, { text });
                return;
            } catch {
                // fall through to the browser path
            }
        }
        if (typeof navigator.share === 'function') {
            // Dismissing the share sheet rejects with AbortError — not a failure to show.
            await navigator.share({ text, url: LOL_EVENT_ACTIVITY_URL }).catch(() => {});
            return;
        }
        await copyLink(LOL_EVENT_ACTIVITY_URL, () => toast.success(t('linkCopied')));
    };

    return (
        <header className="sticky top-0 z-50 flex h-[44px] w-full shrink-0 items-center justify-between bg-[#2547ff] px-4 backdrop-blur-[12px] sm:static sm:h-[28px]">
            <button
                type="button"
                aria-label={t('back')}
                onClick={handleBack}
                className="-ml-2 flex items-center p-2 sm:hidden"
            >
                <ArrowLeftIcon />
            </button>
            <button
                type="button"
                aria-label={t('share')}
                onClick={handleShare}
                className="-mr-2 flex items-center p-2 sm:hidden"
            >
                <ExportIcon />
            </button>
        </header>
    );
});

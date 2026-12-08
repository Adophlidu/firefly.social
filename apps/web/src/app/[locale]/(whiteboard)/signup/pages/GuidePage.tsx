'use client';

import AppleIcon from '@dimensiondev/assets/apple-small.svg';
import GoogleStoreIcon from '@dimensiondev/assets/google-store.svg';
import { PageRoute } from '@dimensiondev/enums';
import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
import { bom } from '@dimensiondev/utils/bom';
import { Trans } from '@lingui/react/macro';
import { useEffect, useState } from 'react';

import { ShadowInAndOut } from '#/app/[locale]/(whiteboard)/components/Signup/ShadowInAndOut.js';
import { SquareButton } from '#/app/[locale]/(whiteboard)/components/Signup/SquareButton.js';
import { openDownloadMobileAppModal } from '#/controllers/openDownloadMobileAppModal.js';
import { Link } from '#/esm/Link.js';
import { bedStead } from '#/fonts/bedStead/index.js';
import { FireflyAccountSVG } from '#/modals/CreateFireflyAccountGuideModal/FireflyAccountSVG.js';

interface GuidePageProps {
    /** a signed-in visitor is being checked or sent on; hold the Sign In button meanwhile */
    busy: boolean;
    onSignIn: () => void;
}

function computeFontSize(windowWidth = 1920) {
    return {
        title: Math.max(20, Math.min(40, (40 / 1920) * windowWidth)),
        tip: Math.max(14, Math.min(18, (18 / 1920) * windowWidth)),
    };
}

export function GuidePage({ busy, onSignIn }: GuidePageProps) {
    // Use SSR-safe default (1920) to avoid hydration mismatch; update to actual viewport in effect.
    const [fontSizes, setFontSizes] = useState(() => computeFontSize());

    const throttledResize = useThrottledCallback(() => {
        setFontSizes(computeFontSize(bom.window?.innerWidth));
    });

    useEffect(() => {
        setFontSizes(computeFontSize(bom.window?.innerWidth));
        bom.window?.addEventListener('resize', throttledResize, { passive: true });
        return () => {
            bom.window?.removeEventListener('resize', throttledResize);
            throttledResize.cancel();
        };
    }, [throttledResize]);

    return (
        // Phones: the artwork on top, then a centred headline and full-width buttons, instead of a
        // left-aligned block under 300px of empty sky (#11829 SU3). Short screens keep the row
        // with room on both sides so the art and headline are not clipped (SU4).
        <div className="no-scrollbar absolute inset-0 z-1 flex flex-col items-center justify-center gap-8 md:flex-row md:gap-[6.875%] [@media(max-height:500px)]:px-10">
            <ShadowInAndOut className="[--card-face-color:#FFF9F5]">
                <FireflyAccountSVG
                    width={'26.46vw'}
                    className="ml-auto max-w-[508px] max-md:mx-auto max-md:!w-[min(56vw,260px)]"
                />
            </ShadowInAndOut>
            <ShadowInAndOut className="w-full max-w-[560px] px-5 text-black max-md:text-center md:px-0 md:pt-[8vw]">
                <h1
                    className={`font-bold uppercase leading-[100%] ${bedStead.className}`}
                    style={{
                        fontSize: `${fontSizes.title}px`,
                    }}
                >
                    <Trans>Everything app for Web3 natives</Trans>
                </h1>
                <p
                    className="mt-4 font-bold leading-[100%]"
                    style={{
                        fontSize: `${fontSizes.tip}px`,
                    }}
                >
                    <Trans>
                        Cross-post to multiple platforms, track friends&apos; trades, uncover alpha in social posts
                    </Trans>
                </p>
                <div className="mt-[3.3vw] flex flex-wrap gap-[32px] font-medium max-md:mt-8 max-md:flex-col max-md:gap-4">
                    <SquareButton
                        className="text-white max-md:w-full"
                        colorMode="dark"
                        loading={busy}
                        onClick={onSignIn}
                    >
                        <Trans>Sign In</Trans>
                    </SquareButton>
                    <SquareButton
                        className="text-black max-md:w-full"
                        colorMode="light"
                        onClick={() => openDownloadMobileAppModal()}
                    >
                        <div className="flex size-full items-center justify-center gap-1">
                            <Trans>Download App</Trans>
                            <AppleIcon width={24} height={24} />
                            <GoogleStoreIcon className="mt-1" width={18} height={19} />
                        </div>
                    </SquareButton>
                </div>
                {/* The way out for a visitor the proxy sent here from a signed-in-only page: this
                    page has no header, back button or tab bar of its own (#12793). */}
                <Link
                    href={PageRoute.Home}
                    className="mt-4 inline-flex min-h-11 items-center font-medium underline underline-offset-4"
                >
                    <Trans>Explore without signing in</Trans>
                </Link>
            </ShadowInAndOut>
        </div>
    );
}
